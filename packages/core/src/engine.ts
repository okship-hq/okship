import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  CLI_VERSION,
  COMMAND_SPECS,
  ERROR_CODE_LIST,
  EXIT_CODES,
  EXIT_CODE_TABLE,
  FREE_ENTITLEMENT,
  buildAllJsonSchemas,
  failedEnvelope,
  getErrorDef,
  makeRunId,
  needsHumanEnvelope,
  okEnvelope,
  type Envelope,
  type ExitCode,
  type Gate,
  type NdjsonEvent
} from '@okship/protocol';
import { SsrfBlockedError, runAudit } from './audit.js';
import {
  readLocalGateRecord,
  spawnDetachedLocalGate,
  type LocalGateRecord
} from './local-gate.js';
import {
  ProviderError,
  createCloudflareAdapter,
  createGitHubAdapter,
  createNeonAdapter,
  createStripeAdapter,
  createVercelAdapter,
  safeGitCommitAndPush,
  submitIndexNow
} from './providers.js';
import { createSecretStore, type SecretKey, type SecretStore } from './secrets.js';
import {
  createInitialState,
  ensureGitignoreEntry,
  readLatestAudit,
  readState,
  saveLatestAudit,
  upsertGateRef,
  writeState
} from './state.js';
import {
  AVAILABLE_MODULES,
  applyAuditAutofix,
  installModule,
  upsertEnvLocal,
  type ModuleName
} from './modules.js';
import { copyTemplateInterpolated, resolveSkillDir, resolveTemplateDir } from './templates.js';
import { DnsLookupError, isValidDomain, isValidHttpUrl, isValidSlug } from './validation.js';

export interface EngineContext {
  cwd: string;
  dryRun?: boolean;
  yes?: boolean;
  nonInteractive?: boolean;
  openBrowser?: boolean;
  cloudUrl?: string;
  fetchImpl?: typeof fetch;
  secretStore?: SecretStore;
  allowPrivateNetwork?: boolean;
  onEvent?: (event: NdjsonEvent) => void;
  gateLauncher?: (opts: Parameters<typeof spawnDetachedLocalGate>[0]) => Promise<Gate>;
}

export interface CommandOutcome {
  envelope: Envelope;
  exitCode: ExitCode;
}

function emit(ctx: EngineContext, runId: string, event: NdjsonEvent['event'], extra?: Partial<NdjsonEvent>) {
  ctx.onEvent?.({
    event,
    ts: new Date().toISOString(),
    run_id: runId,
    ...extra
  });
}

function checkCmdVersion(cmd: string, args: string[]): string | null {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

export function getDefaultCloudUrl(ctx: EngineContext): string {
  const store = ctx.secretStore ?? createSecretStore();
  return (
    ctx.cloudUrl ||
    process.env.OKSHIP_CLOUD_URL ||
    store.get('okship_cloud_url') ||
    'https://okship.vyrakit.com'
  ).replace(/\/$/, '');
}

async function findReusableLocalGate(
  ctx: EngineContext,
  action?: string
): Promise<Gate | null> {
  if (!action) return null;
  const state = readState(ctx.cwd);
  if (!state) return null;
  const candidate = state.gates.find(
    (g) =>
      g.action === action &&
      g.status === 'pending' &&
      Date.parse(g.expires_at) > Date.now()
  );
  if (!candidate) return null;
  const rec = readLocalGateRecord(ctx.cwd, candidate.id);
  if (!rec || rec.status !== 'pending' || !rec.url) return null;
  if (Date.parse(rec.expires_at) <= Date.now()) return null;
  try {
    const res = await fetch(rec.url, { method: 'GET' });
    if (!res.ok) return null;
  } catch {
    return null;
  }
  return {
    id: rec.id,
    type: rec.type,
    provider: rec.provider,
    title: rec.title,
    reason: rec.reason,
    risk: rec.risk,
    status: 'pending',
    url: rec.url,
    expires_at: rec.expires_at,
    wait_cmd: `okship wait ${rec.id} --json`,
    resume_cmd: 'okship resume --json',
    agent_instruction:
      rec.type === 'auth'
        ? 'STOP and show gate.url to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd — do NOT block on wait in the same turn. Never ask the user to paste tokens or secrets into chat.'
        : 'STOP and show gate.url and reason to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd — do NOT block on wait in the same turn.',
    metadata: rec.metadata
  };
}

async function createGate(
  ctx: EngineContext,
  opts: Parameters<typeof spawnDetachedLocalGate>[0]
): Promise<Gate> {
  if (ctx.gateLauncher) return ctx.gateLauncher(opts);

  // Reuse an already-open local gate for the exact same action
  if (opts.action) {
    const existing = await findReusableLocalGate(ctx, opts.action);
    if (existing) return existing;
  }

  const store = ctx.secretStore ?? createSecretStore();
  const cloudToken = store.get('okship_cloud');
  const shouldTryCloud = opts.type !== 'auth' && Boolean(cloudToken);

  if (shouldTryCloud && cloudToken) {
    const cloudBase = getDefaultCloudUrl(ctx);
    const fetchImpl = ctx.fetchImpl ?? fetch;
    try {
      const res = await fetchImpl(`${cloudBase}/api/v1/gates`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${cloudToken}`
        },
        body: JSON.stringify({
          type: opts.type,
          provider: opts.provider,
          title: opts.title,
          reason: opts.reason,
          risk: opts.risk,
          metadata: { action: opts.action, ...opts.metadata }
        })
      });
      if (res.ok) {
        const cloudGate = (await res.json()) as Gate;
        return cloudGate;
      }
    } catch {
      // fall through cleanly to localhost gate
    }
  }

  return spawnDetachedLocalGate({
    ...opts,
    openBrowser: ctx.openBrowser && !ctx.nonInteractive
  });
}

export async function cmdInit(
  ctx: EngineContext,
  args: {
    slug: string;
    template?: string;
    brand?: string;
    domain?: string;
    adopt?: boolean;
    stack?: string;
    theme?: string;
    provider?: string;
  }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'init', runId, startedAt, dryRun: ctx.dryRun };

  const rawStack = (args.stack ?? 'minimal').toLowerCase();
  if (!['minimal', 'saas', 'ai-saas'].includes(rawStack)) {
    return failedEnvelope(
      'E_INPUT_INVALID_SLUG',
      `Unsupported stack "${args.stack}". Use minimal, saas, or ai-saas.`,
      { ...baseOpts, fix: 'Pass --stack minimal, --stack saas, or --stack ai-saas.' }
    );
  }
  const resolvedStack = rawStack as 'minimal' | 'saas' | 'ai-saas';
  const STACK_MODULES: Record<'minimal' | 'saas' | 'ai-saas', ModuleName[]> = {
    minimal: [],
    saas: ['db', 'auth', 'billing', 'ui', 'email', 'blog', 'admin'],
    'ai-saas': ['db', 'auth', 'billing', 'credits', 'ai', 'ui', 'email', 'blog', 'admin']
  };

  // Support adopting an existing project via `okship init .` or `--adopt`
  const isAdopt = args.slug === '.' || Boolean(args.adopt);
  let resolvedSlug = args.slug;
  let targetDir = path.basename(ctx.cwd) === args.slug ? ctx.cwd : path.join(ctx.cwd, args.slug);

  if (isAdopt) {
    targetDir = args.slug === '.' ? ctx.cwd : path.resolve(ctx.cwd, args.slug);
    const pkgPath = path.join(targetDir, 'package.json');
    let pkgName = '';
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { name?: string };
        pkgName = (pkg.name ?? '').replace(/^@[^/]+\//, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
      } catch {
        // ignore
      }
    }
    const baseName = path.basename(targetDir).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    resolvedSlug = pkgName && isValidSlug(pkgName) ? pkgName : baseName && isValidSlug(baseName) ? baseName : 'my-app';
  }

  if (!isAdopt && !isValidSlug(resolvedSlug)) {
    return failedEnvelope(
      'E_INPUT_INVALID_SLUG',
      `Invalid slug "${args.slug}".`,
      baseOpts
    );
  }
  if (args.domain && !isValidDomain(args.domain)) {
    return failedEnvelope(
      'E_INPUT_INVALID_DOMAIN',
      `Invalid domain "${args.domain}".`,
      baseOpts
    );
  }

  if (readState(targetDir)) {
    return failedEnvelope(
      'E_PROJECT_ALREADY_EXISTS',
      `Directory ${targetDir} already has .okship/state.json.`,
      baseOpts
    );
  }

  const templateName = args.template ?? 'next-saas';
  const brand = args.brand ?? resolvedSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const domain = args.domain ?? `${resolvedSlug}.example.com`;
  const indexnowKey = crypto.randomBytes(16).toString('hex');

  if (isAdopt) {
    if (ctx.dryRun) {
      return okEnvelope(
        {
          mode: 'adopt',
          target_dir: targetDir,
          project: resolvedSlug,
          brand,
          planned_files: ['.okship/state.json', 'AGENTS.md (if missing)', '.agents/skills/okship/SKILL.md']
        },
        baseOpts
      );
    }
    let filesCreated = 0;
    const agentsPath = path.join(targetDir, 'AGENTS.md');
    if (!fs.existsSync(agentsPath)) {
      fs.writeFileSync(
        agentsPath,
        `# AGENTS.md — ${brand}\n\nManaged with okship. Run \`okship status --json\`, \`okship doctor --json\`, \`okship audit --fix --json\`, and \`okship deploy --prod --json\`.\n`,
        'utf8'
      );
      filesCreated += 1;
    }
    try {
      const skillSrc = resolveSkillDir();
      const skillDest = path.join(targetDir, '.agents', 'skills', 'okship');
      const copied = copyTemplateInterpolated(skillSrc, skillDest, { slug: resolvedSlug, brand, domain });
      filesCreated += copied.length;
    } catch {
      // ignore if skill unavailable
    }
    ensureGitignoreEntry(targetDir, '.okship/');
    const state = createInitialState({
      project: resolvedSlug,
      brand,
      template: 'adopted',
      domain: args.domain ?? null,
      indexnowKey
    });
    state.last_run_id = runId;
    writeState(targetDir, state);
    return okEnvelope(
      {
        mode: 'adopt',
        project: resolvedSlug,
        brand,
        target_dir: targetDir,
        files_created: filesCreated + 1,
        state_file: path.join(targetDir, '.okship', 'state.json')
      },
      {
        ...baseOpts,
        next: [
          { cmd: 'okship doctor --json', why: 'Check environment and credential status.', auto: true },
          { cmd: 'okship audit --fix --json', why: 'Add missing SEO, AI discovery, and compliance files safely.', auto: false }
        ]
      }
    );
  }

  if (ctx.dryRun) {
    return okEnvelope(
      {
        target_dir: targetDir,
        slug: resolvedSlug,
        brand,
        template: templateName,
        stack: resolvedStack,
        theme: args.theme ?? 'obsidian',
        provider: args.provider ?? 'stripe',
        domain,
        planned_modules: STACK_MODULES[resolvedStack],
        planned_files: ['AGENTS.md', '.agents/skills/okship/SKILL.md', 'public/llms.txt', 'public/robots.txt', 'src/app/privacy/page.tsx', 'src/app/terms/page.tsx', 'src/app/refund/page.tsx', '.okship/state.json']
      },
      {
        ...baseOpts,
        next: [{ cmd: `okship init ${resolvedSlug} --stack ${resolvedStack} --json`, why: 'Create the project files.', auto: true }]
      }
    );
  }

  emit(ctx, runId, 'step.start', { step: 'init', message: `Scaffolding ${resolvedSlug}` });
  const tplDir = resolveTemplateDir(templateName);
  const createdFiles = copyTemplateInterpolated(tplDir, targetDir, {
    slug: resolvedSlug,
    brand,
    domain,
    indexnow_key: indexnowKey
  });

  // Add IndexNow key file
  const keyFile = path.join(targetDir, 'public', `${indexnowKey}.txt`);
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(keyFile, indexnowKey, 'utf8');
  createdFiles.push(keyFile);

  // Copy Agent Skill into .agents/skills/okship/
  try {
    const skillSrc = resolveSkillDir();
    const skillDest = path.join(targetDir, '.agents', 'skills', 'okship');
    copyTemplateInterpolated(skillSrc, skillDest, { slug: resolvedSlug, brand, domain });
  } catch {
    // Non-fatal if skill bundle omitted
  }

  ensureGitignoreEntry(targetDir, '.okship/');
  const state = createInitialState({
    project: resolvedSlug,
    brand,
    template: templateName,
    domain: args.domain ?? null,
    indexnowKey
  });
  state.last_run_id = runId;
  writeState(targetDir, state);

  const modulesInstalled: ModuleName[] = [];
  const stackWarnings: string[] = [];
  let moduleFilesCount = 0;
  for (const mod of STACK_MODULES[resolvedStack]) {
    emit(ctx, runId, 'step.progress', { step: `add.${mod}`, message: `Installing module ${mod}` });
    const modRes = installModule(targetDir, mod, {
      provider: args.provider,
      theme: args.theme,
      force: true
    });
    modulesInstalled.push(mod);
    moduleFilesCount += modRes.files_written.length;
    stackWarnings.push(...modRes.warnings);
  }

  emit(ctx, runId, 'step.done', { step: 'init', message: `Created ${createdFiles.length + moduleFilesCount} files` });
  return okEnvelope(
    {
      project: resolvedSlug,
      brand,
      template: templateName,
      stack: resolvedStack,
      theme: args.theme ?? 'obsidian',
      provider: args.provider ?? 'stripe',
      modules_installed: modulesInstalled,
      target_dir: targetDir,
      files_created: createdFiles.length + moduleFilesCount,
      indexnow_key_file: `public/${indexnowKey}.txt`,
      state_file: path.join(targetDir, '.okship', 'state.json')
    },
    {
      ...baseOpts,
      warnings: stackWarnings,
      next: [
        { cmd: `cd "${targetDir}" && npm install`, why: 'Install project dependencies.', auto: false },
        { cmd: `okship doctor --cwd "${targetDir}" --json`, why: 'Check environment and credential status.', auto: true },
        { cmd: `okship plan --cwd "${targetDir}" --json`, why: 'Preview deployment steps and human gates.', auto: true }
      ]
    }
  );
}

export async function cmdDoctor(
  ctx: EngineContext,
  args?: { url?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'doctor', runId, startedAt, dryRun: ctx.dryRun };
  const store = ctx.secretStore ?? createSecretStore();
  const state = readState(ctx.cwd);

  const nodeMajor = Number(process.versions.node.split('.')[0] ?? 0);
  const gitVer = checkCmdVersion('git', ['--version']);
  const checks: { id: string; pass: boolean; detail: string; fix?: string }[] = [
    {
      id: 'runtime.node',
      pass: nodeMajor >= 20,
      detail: `Node ${process.version}`,
      fix: nodeMajor >= 20 ? undefined : 'Install Node.js 20 or newer.'
    },
    {
      id: 'runtime.git',
      pass: Boolean(gitVer),
      detail: gitVer ?? 'git not found',
      fix: gitVer ? undefined : 'Install git.'
    },
    {
      id: 'project.state',
      pass: Boolean(state),
      detail: state ? `Initialized project "${state.project}"` : 'No .okship/state.json in cwd',
      fix: state ? undefined : 'Run okship init <slug> --json.'
    },
    {
      id: 'secrets.backend',
      pass: true,
      detail: `Keychain backend: ${store.backend()}`
    },
    {
      id: 'cred.vercel',
      pass: store.has('vercel'),
      detail: store.has('vercel') ? 'present (value hidden)' : 'not connected',
      fix: store.has('vercel') ? undefined : 'Run okship connect vercel --json.'
    },
    {
      id: 'cred.github',
      pass: store.has('github'),
      detail: store.has('github') ? 'present (value hidden)' : 'not connected (optional)',
      fix: store.has('github') ? undefined : 'Run okship connect github --json if you want auto-repo creation.'
    },
    {
      id: 'cred.cloudflare',
      pass: store.has('cloudflare'),
      detail: store.has('cloudflare') ? 'present (value hidden)' : 'not connected (optional)'
    },
    {
      id: 'cred.stripe',
      pass: store.has('stripe'),
      detail: store.has('stripe') ? 'present (value hidden)' : 'not connected (optional)'
    },
    {
      id: 'cred.neon',
      pass: store.has('neon'),
      detail: store.has('neon') ? 'present (value hidden)' : 'not connected (optional)'
    }
  ];

  // Live health check only when --url is explicitly passed or the project has actually been deployed
  const isDeployed = Boolean(state?.steps.deploy === 'done' || state?.resources.vercel_url);
  const targetUrl =
    args?.url ??
    (isDeployed
      ? state?.resources.vercel_url ?? (state?.resources.domain ? `https://${state.resources.domain}` : undefined)
      : undefined);
  if (targetUrl && isValidHttpUrl(targetUrl)) {
    const healthUrl = `${targetUrl.replace(/\/$/, '')}/api/health`;
    try {
      const fetchImpl = ctx.fetchImpl ?? fetch;
      const res = await fetchImpl(healthUrl, { method: 'GET' });
      checks.push({
        id: 'live.health',
        pass: res.ok,
        detail: `${healthUrl} -> HTTP ${res.status}`,
        fix: res.ok ? undefined : 'Check deployment logs on Vercel.'
      });
    } catch (err) {
      checks.push({
        id: 'live.health',
        pass: false,
        detail: `${healthUrl} unreachable: ${(err as Error).message}`,
        fix: 'Verify the deployment URL is live.'
      });
    }
  }

  const requiredIds = new Set(['runtime.node', 'runtime.git']);
  const ready = checks.filter((c) => requiredIds.has(c.id)).every((c) => c.pass);
  const warnings = checks
    .filter((c) => !c.pass && !requiredIds.has(c.id))
    .map((c) => `${c.id}: ${c.detail}`);

  return okEnvelope(
    {
      ready,
      secret_backend: store.backend(),
      credentials: {
        vercel: store.has('vercel'),
        github: store.has('github'),
        cloudflare: store.has('cloudflare'),
        stripe: store.has('stripe'),
        neon: store.has('neon'),
        okship_cloud: store.has('okship_cloud')
      },
      checks
    },
    {
      ...baseOpts,
      warnings,
      next: !store.has('vercel')
        ? [{ cmd: 'okship connect vercel --json', why: 'Connect Vercel before deploying.', auto: true }]
        : state
          ? [{ cmd: 'okship plan --json', why: 'Preview deployment plan.', auto: true }]
          : []
    }
  );
}

export async function cmdPlan(ctx: EngineContext): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'plan', runId, startedAt, dryRun: true };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope('E_PROJECT_NOT_INITIALIZED', 'No .okship/state.json found.', baseOpts);
  }
  const store = ctx.secretStore ?? createSecretStore();

  const steps = [
    {
      step: 'init',
      status: state.steps.init ?? 'pending',
      mutates_remote: false,
      gate: null,
      cost_usd: 0
    },
    {
      step: 'connect.vercel',
      status: store.has('vercel') ? 'done' : 'pending',
      mutates_remote: false,
      gate: store.has('vercel') ? null : 'auth',
      cost_usd: 0
    },
    {
      step: 'connect.github',
      status: store.has('github') ? 'done' : 'pending',
      mutates_remote: false,
      gate: store.has('github') ? null : 'auth (optional)',
      cost_usd: 0
    },
    {
      step: 'deploy',
      status: state.steps.deploy ?? 'pending',
      mutates_remote: true,
      gate: 'confirm (on first prod deploy)',
      cost_usd: 0
    },
    {
      step: 'domain',
      status: state.resources.domain ? state.steps.domain ?? 'pending' : 'skipped',
      mutates_remote: Boolean(state.resources.domain),
      gate: state.resources.domain ? 'confirm / input (DNS)' : null,
      cost_usd: 0
    },
    {
      step: 'audit',
      status: state.steps.audit ?? 'pending',
      mutates_remote: false,
      gate: null,
      cost_usd: 0
    },
    {
      step: 'launch',
      status: state.steps.launch ?? 'pending',
      mutates_remote: true,
      gate: null,
      cost_usd: 0
    }
  ];

  return okEnvelope(
    {
      project: state.project,
      plan: 'free',
      estimated_cost_usd: 0,
      steps,
      resources: state.resources
    },
    {
      ...baseOpts,
      next: !store.has('vercel')
        ? [{ cmd: 'okship connect vercel --json', why: 'Authorize Vercel via local gate.', auto: true }]
        : [{ cmd: 'okship deploy --prod --json', why: 'Deploy the project to Vercel.', auto: false }]
    }
  );
}

export async function cmdConnect(
  ctx: EngineContext,
  args: { provider: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'connect', runId, startedAt, dryRun: ctx.dryRun };
  const provider = args.provider.toLowerCase();

  if (!['github', 'vercel', 'cloudflare', 'stripe', 'neon'].includes(provider)) {
    return failedEnvelope(
      'E_INPUT_UNKNOWN_PROVIDER',
      `Unsupported provider "${args.provider}".`,
      baseOpts
    );
  }

  const store = ctx.secretStore ?? createSecretStore();
  if (store.has(provider as SecretKey)) {
    return okEnvelope(
      {
        provider,
        connected: true,
        backend: store.backend(),
        note: 'Credential already present (value hidden).'
      },
      {
        ...baseOpts,
        next: [{ cmd: 'okship doctor --json', why: 'Verify environment readiness.', auto: true }]
      }
    );
  }

  if (ctx.dryRun) {
    return okEnvelope(
      {
        provider,
        connected: false,
        planned_gate: 'auth',
        description: `Would open localhost ephemeral form to store ${provider} token in ${store.backend()}.`
      },
      baseOpts
    );
  }

  const gate = await createGate(ctx, {
    cwd: ctx.cwd,
    type: 'auth',
    provider,
    title: `Connect your ${provider} account`,
    reason: `okship needs a scoped ${provider} token. It is captured on 127.0.0.1 and stored straight in your OS keychain — never in AI chat or cloud storage.`,
    risk: 'medium',
    secretKey: provider as SecretKey,
    action: `connect.${provider}`
  });

  const state = readState(ctx.cwd);
  if (state) {
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: 'pending',
      action: `connect.${provider}`,
      url: gate.url,
      cloud_url: gate.cloud_url,
      expires_at: gate.expires_at,
      updated_at: new Date().toISOString()
    });
    nextState.pending_resume = { command: 'doctor', args: {} };
    nextState.last_run_id = runId;
    writeState(ctx.cwd, nextState);
  }

  emit(ctx, runId, 'gate.opened', { step: `connect.${provider}`, data: { gate_id: gate.id, url: gate.url } });
  return needsHumanEnvelope(gate, baseOpts, { provider, backend: store.backend() });
}

function loadEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const eq = line.indexOf('=');
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && val) out[key] = val;
  }
  return out;
}

export async function cmdAdd(
  ctx: EngineContext,
  args: { module: string; provider?: string; force?: boolean; theme?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'add', runId, startedAt, dryRun: ctx.dryRun };
  const mod = args.module.trim().toLowerCase() as ModuleName;

  if (!AVAILABLE_MODULES.includes(mod)) {
    return failedEnvelope(
      'E_INPUT_INVALID_SLUG',
      `Unknown module "${args.module}". Available: ${AVAILABLE_MODULES.join(', ')}.`,
      { ...baseOpts, fix: `Use one of: ${AVAILABLE_MODULES.join(', ')}.` }
    );
  }

  // Billing gate hook (disabled during free beta unless OKSHIP_ENFORCE_PRO=1)
  if (
    process.env.OKSHIP_ENFORCE_PRO === '1' &&
    ['billing', 'email', 'blog'].includes(mod)
  ) {
    return failedEnvelope(
      'E_INTERNAL_ERROR',
      `Module "${mod}" requires a Pro entitlement.`,
      {
        ...baseOpts,
        fix: `Upgrade at ${getDefaultCloudUrl(ctx)}/pricing or run without OKSHIP_ENFORCE_PRO during beta.`
      }
    );
  }

  try {
    const res = installModule(ctx.cwd, mod, {
      provider: args.provider,
      dryRun: ctx.dryRun,
      force: args.force,
      theme: args.theme
    });
    return okEnvelope(
      res as unknown as Record<string, unknown>,
      {
        ...baseOpts,
        warnings: [...res.warnings, ...res.conflicts],
        next: [
          ...(Object.keys(res.deps_added).length || Object.keys(res.dev_deps_added).length
            ? [{ cmd: 'npm install', why: 'Install newly added module dependencies.', auto: true }]
            : []),
          { cmd: 'okship status --json', why: 'Inspect updated project steps.', auto: true }
        ]
      }
    );
  } catch (err) {
    return failedEnvelope('E_INPUT_INVALID_SLUG', (err as Error).message, baseOpts);
  }
}

export async function cmdDeploy(
  ctx: EngineContext,
  args?: { prod?: boolean; skipGithub?: boolean; approvedGateId?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'deploy', runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope('E_PROJECT_NOT_INITIALIZED', 'No .okship/state.json found.', baseOpts);
  }

  const store = ctx.secretStore ?? createSecretStore();
  const vercelToken = store.get('vercel');
  const githubToken = store.get('github');
  const isProd = Boolean(args?.prod);

  if (!vercelToken && !ctx.dryRun) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: 'auth',
      provider: 'vercel',
      title: 'Connect your Vercel account',
      reason: 'Deploying requires a Vercel access token stored in your OS keychain.',
      risk: 'medium',
      secretKey: 'vercel',
      action: 'connect.vercel'
    });
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: 'pending',
      action: 'connect.vercel',
      url: gate.url,
      expires_at: gate.expires_at,
      updated_at: new Date().toISOString()
    });
    nextState.pending_resume = { command: 'deploy', args: { prod: isProd, skipGithub: args?.skipGithub } };
    nextState.last_run_id = runId;
    writeState(ctx.cwd, nextState);
    return needsHumanEnvelope(gate, baseOpts, { missing: 'vercel' });
  }

  if (ctx.dryRun) {
    return okEnvelope(
      {
        project: state.project,
        target: isProd ? 'production' : 'preview',
        will_create_github_repo: !args?.skipGithub && !state.resources.github_repo && Boolean(githubToken),
        will_create_vercel_project: !state.resources.vercel_project_id,
        estimated_cost_usd: 0
      },
      baseOpts
    );
  }

  // First production deploy requires human confirmation gate unless approved already
  const alreadyApproved =
    (args?.approvedGateId &&
      state.gates.some(
        (g) => g.id === args.approvedGateId && g.action === 'deploy.prod' && g.status === 'approved'
      )) ||
    state.gates.some((g) => g.action === 'deploy.prod' && g.status === 'approved');

  if (isProd && !alreadyApproved && !state.resources.vercel_url) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: 'confirm',
      provider: 'vercel',
      title: `Confirm first production deploy for ${state.project}`,
      reason: `This will publish "${state.project}" live to Vercel production (${args?.skipGithub || !githubToken ? 'Vercel only' : 'GitHub + Vercel'}).`,
      risk: 'medium',
      action: 'deploy.prod',
      metadata: { project: state.project, target: 'production' }
    });
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: 'pending',
      action: 'deploy.prod',
      url: gate.url,
      cloud_url: gate.cloud_url,
      expires_at: gate.expires_at,
      updated_at: new Date().toISOString()
    });
    nextState.pending_resume = { command: 'deploy', args: { prod: true, skipGithub: args?.skipGithub } };
    nextState.last_run_id = runId;
    writeState(ctx.cwd, nextState);
    return needsHumanEnvelope(gate, baseOpts, { project: state.project, target: 'production' });
  }

  const fetchImpl = ctx.fetchImpl ?? fetch;
  try {
    let githubRepo = state.resources.github_repo;
    let gitPushResult: { pushed: boolean; committed?: boolean; error?: string } | null = null;
    if (!args?.skipGithub && githubToken && !githubRepo) {
      emit(ctx, runId, 'step.start', { step: 'github.repo', message: `Ensuring GitHub repo ${state.project}` });
      const gh = createGitHubAdapter(githubToken, fetchImpl);
      const repo = await gh.ensureRepo(state.project, true);
      githubRepo = repo.full_name;
      state.steps['connect.github'] = 'done';
      emit(ctx, runId, 'step.done', { step: 'github.repo', data: { full_name: githubRepo } });
    }

    if (!args?.skipGithub && githubToken && githubRepo && !ctx.fetchImpl) {
      // Only run real git push when not running against a mocked fetchImpl
      emit(ctx, runId, 'step.start', { step: 'github.push', message: `Pushing to ${githubRepo}` });
      const pushRes = safeGitCommitAndPush({
        cwd: ctx.cwd,
        repoFullName: githubRepo,
        token: githubToken
      });
      gitPushResult = { pushed: pushRes.pushed, committed: pushRes.committed, error: pushRes.error };
      emit(ctx, runId, pushRes.pushed ? 'step.done' : 'step.failed', {
        step: 'github.push',
        message: pushRes.pushed ? 'Pushed source cleanly' : pushRes.error
      });
    }

    emit(ctx, runId, 'step.start', { step: 'vercel.deploy', message: `Deploying ${state.project}` });
    const vercel = createVercelAdapter(vercelToken!, fetchImpl);
    const project = await vercel.ensureProject(state.project);

    // Sync .env.local keys to Vercel encrypted env vars (never logs or returns values)
    let envKeysSynced: string[] = [];
    const envVars = loadEnvFile(path.join(ctx.cwd, '.env.local'));
    if (Object.keys(envVars).length > 0 && typeof vercel.syncEnvVars === 'function') {
      try {
        const synced = await vercel.syncEnvVars(project.id, envVars, isProd ? ['production', 'preview'] : ['preview']);
        envKeysSynced = synced.synced;
      } catch {
        // Non-fatal; report empty synced list
      }
    }

    const deployment = await vercel.createDeployment({
      projectName: project.name,
      cwd: ctx.cwd,
      target: isProd ? 'production' : 'preview'
    });

    state.steps['connect.vercel'] = 'done';
    state.steps.deploy = 'done';
    state.resources.github_repo = githubRepo;
    state.resources.vercel_project_id = project.id;
    state.resources.vercel_url = deployment.url;
    state.pending_resume = null;
    state.last_run_id = runId;
    writeState(ctx.cwd, state);

    emit(ctx, runId, 'step.done', { step: 'vercel.deploy', data: { url: deployment.url } });
    return okEnvelope(
      {
        project: state.project,
        target: isProd ? 'production' : 'preview',
        github_repo: githubRepo,
        git_push: gitPushResult,
        vercel_project_id: project.id,
        deployment_id: deployment.id,
        url: deployment.url,
        ready_state: deployment.readyState,
        env_keys_synced: envKeysSynced
      },
      {
        ...baseOpts,
        next: [
          { cmd: `okship audit --url "${deployment.url}" --json`, why: 'Verify security, SEO, AI discoverability, and compliance.', auto: true },
          ...(state.resources.domain
            ? [{ cmd: `okship domain add ${state.resources.domain} --json`, why: 'Attach custom domain.', auto: false }]
            : [])
        ]
      }
    );
  } catch (err) {
    if (err instanceof ProviderError) {
      return failedEnvelope(
        err.retryable ? 'E_PROVIDER_UNAVAILABLE' : 'E_PROVIDER_REJECTED',
        err.message,
        {
          ...baseOpts,
          provider_message: err.message,
          retry_after_s: err.retryable ? 30 : undefined
        }
      );
    }
    return failedEnvelope('E_INTERNAL_ERROR', (err as Error).message, baseOpts);
  }
}

export async function cmdDomainAdd(
  ctx: EngineContext,
  args: { domain: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'domain add', runId, startedAt, dryRun: ctx.dryRun };
  const domain = args.domain.trim().toLowerCase();

  if (!isValidDomain(domain)) {
    return failedEnvelope('E_INPUT_INVALID_DOMAIN', `Invalid domain "${args.domain}".`, baseOpts);
  }
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope('E_PROJECT_NOT_INITIALIZED', 'No .okship/state.json found.', baseOpts);
  }

  const isApex = domain.split('.').length === 2;
  const dnsInstructions = isApex
    ? [{ type: 'A' as const, name: '@', value: '76.76.21.21' }]
    : [{ type: 'CNAME' as const, name: domain.split('.')[0]!, value: 'cname.vercel-dns.com' }];

  if (ctx.dryRun) {
    return okEnvelope(
      { domain, dns_records: dnsInstructions, project: state.project },
      baseOpts
    );
  }

  const store = ctx.secretStore ?? createSecretStore();
  const vercelToken = store.get('vercel');
  if (!vercelToken) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: 'auth',
      provider: 'vercel',
      title: 'Connect your Vercel account',
      reason: 'Attaching a custom domain requires Vercel credentials.',
      risk: 'medium',
      secretKey: 'vercel',
      action: 'connect.vercel'
    });
    const nextState = upsertGateRef(state, {
      id: gate.id,
      type: gate.type,
      provider: gate.provider,
      status: 'pending',
      action: 'connect.vercel',
      url: gate.url,
      expires_at: gate.expires_at,
      updated_at: new Date().toISOString()
    });
    nextState.pending_resume = { command: 'domain add', args: { domain } };
    writeState(ctx.cwd, nextState);
    return needsHumanEnvelope(gate, baseOpts);
  }

  const fetchImpl = ctx.fetchImpl ?? fetch;
  try {
    const vercel = createVercelAdapter(vercelToken, fetchImpl);
    const projectRef = state.resources.vercel_project_id ?? state.project;
    const attached = await vercel.attachDomain(projectRef, domain);

    let dnsConfigured = false;
    const cfToken = store.get('cloudflare');
    if (cfToken) {
      const cf = createCloudflareAdapter(cfToken, fetchImpl);
      const zone = await cf.findZone(domain);
      if (zone) {
        for (const rec of dnsInstructions) {
          await cf.upsertDnsRecord(zone.id, {
            type: rec.type,
            name: rec.name === '@' ? zone.name : domain,
            content: rec.value,
            proxied: false
          });
        }
        dnsConfigured = true;
      }
    }

    state.resources.domain = domain;
    state.steps.domain = attached.verified || dnsConfigured ? 'done' : 'pending';
    state.pending_resume = null;
    writeState(ctx.cwd, state);

    return okEnvelope(
      {
        domain,
        verified: attached.verified,
        dns_auto_configured: dnsConfigured,
        dns_records: dnsInstructions
      },
      {
        ...baseOpts,
        next: [
          { cmd: `okship audit --url "https://${domain}" --json`, why: 'Verify HTTPS, SEO, AI discoverability, and compliance.', auto: true }
        ]
      }
    );
  } catch (err) {
    if (err instanceof ProviderError) {
      return failedEnvelope(
        err.retryable ? 'E_PROVIDER_UNAVAILABLE' : 'E_PROVIDER_REJECTED',
        err.message,
        { ...baseOpts, provider_message: err.message }
      );
    }
    return failedEnvelope('E_INTERNAL_ERROR', (err as Error).message, baseOpts);
  }
}

export async function cmdAudit(
  ctx: EngineContext,
  args?: { url?: string; minScore?: number; fix?: boolean; local?: boolean }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'audit', runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  const autofixedFiles = args?.fix && !ctx.dryRun ? applyAuditAutofix(ctx.cwd) : [];
  const targetUrl =
    args?.url ??
    (state?.resources.domain ? `https://${state.resources.domain}` : undefined) ??
    state?.resources.vercel_url;

  if (!targetUrl && autofixedFiles.length > 0) {
    return okEnvelope(
      { autofixed_files: autofixedFiles, note: 'Applied local audit fixes. Pass --url after deploy to score live site.' },
      baseOpts
    );
  }
  if (!targetUrl) {
    return failedEnvelope(
      'E_INPUT_INVALID_URL',
      'No URL provided and no deployed URL found in .okship/state.json.',
      {
        ...baseOpts,
        fix: 'Pass --url https://your-site.com (or --local http://localhost:3000) or run okship deploy first.'
      }
    );
  }
  if (!isValidHttpUrl(targetUrl)) {
    return failedEnvelope('E_INPUT_INVALID_URL', `Invalid URL "${targetUrl}".`, baseOpts);
  }

  try {
    emit(ctx, runId, 'step.start', { step: 'audit', message: `Auditing ${targetUrl}` });
    const result = await runAudit(targetUrl, {
      fetchImpl: ctx.fetchImpl,
      allowPrivateNetwork: Boolean(ctx.allowPrivateNetwork || args?.local)
    });
    if (state) {
      saveLatestAudit(ctx.cwd, result);
      state.steps.audit = 'done';
      state.last_run_id = runId;
      writeState(ctx.cwd, state);
    }
    emit(ctx, runId, 'step.done', { step: 'audit', data: { score: result.score, grade: result.grade } });

    if (typeof args?.minScore === 'number' && result.score < args.minScore) {
      return failedEnvelope(
        'E_AUDIT_FAILED',
        `Score ${result.score}/100 is below required minimum ${args.minScore}.`,
        { ...baseOpts, data: result as unknown as Record<string, unknown> }
      );
    }

    return okEnvelope(result as unknown as Record<string, unknown>, {
      ...baseOpts,
      next: result.score < 90
        ? [{ cmd: 'okship explain E_AUDIT_FAILED --json', why: 'Inspect remediation guidance for failing checks.', auto: true }]
        : [{ cmd: `okship launch --url "${targetUrl}" --json`, why: 'Submit sitemap to IndexNow and generate launch kit.', auto: false }]
    });
  } catch (err) {
    if (err instanceof DnsLookupError) {
      return failedEnvelope('E_AUDIT_FETCH_FAILED', err.message, baseOpts);
    }
    if (err instanceof SsrfBlockedError) {
      return failedEnvelope(
        'E_AUDIT_SSRF_BLOCKED',
        err.message,
        {
          ...baseOpts,
          fix: 'Pass --local when intentionally auditing a localhost dev server before deployment.'
        }
      );
    }
    return failedEnvelope('E_AUDIT_FETCH_FAILED', (err as Error).message, baseOpts);
  }
}

export async function cmdLaunch(
  ctx: EngineContext,
  args?: { url?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'launch', runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  const rawUrl =
    args?.url ??
    (state?.resources.domain ? `https://${state.resources.domain}` : undefined) ??
    state?.resources.vercel_url;

  if (!rawUrl || !isValidHttpUrl(rawUrl)) {
    return failedEnvelope(
      'E_INPUT_INVALID_URL',
      'Pass --url https://your-domain.com to run launch.',
      baseOpts
    );
  }
  const u = new URL(rawUrl);
  const host = u.hostname;
  const origin = u.origin;
  const brand = state?.brand ?? host;
  const urls = [
    origin,
    `${origin}/llms.txt`,
    `${origin}/privacy`,
    `${origin}/terms`,
    `${origin}/refund`
  ];

  const key = state?.resources.indexnow_key ?? crypto.randomBytes(16).toString('hex');
  let indexnow: { submitted: boolean; status?: number; accepted?: boolean } = {
    submitted: false
  };

  if (!ctx.dryRun && state?.resources.indexnow_key) {
    try {
      const res = await submitIndexNow({
        host,
        key,
        urls,
        fetchImpl: ctx.fetchImpl
      });
      indexnow = { submitted: true, status: res.status, accepted: res.accepted };
    } catch {
      indexnow = { submitted: false };
    }
  }

  const launchPack = {
    x_post: `Just shipped ${brand} (${origin}) with okship.\n\nAI handled init → deploy → audit → IndexNow.\nI only clicked approve at the human gates.`,
    show_hn_title: `Show HN: ${brand}`,
    show_hn_url: origin,
    directories: [
      'https://search.google.com/search-console',
      'https://www.bing.com/webmasters',
      'https://www.producthunt.com/posts/new',
      'https://news.ycombinator.com/submit'
    ]
  };

  if (state && !ctx.dryRun) {
    state.steps.launch = 'done';
    state.last_run_id = runId;
    writeState(ctx.cwd, state);
  }

  return okEnvelope(
    {
      url: origin,
      host,
      indexnow,
      submitted_urls: urls,
      launch_pack: launchPack
    },
    baseOpts
  );
}

export async function cmdGates(ctx: EngineContext): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const state = readState(ctx.cwd);
  const gates = (state?.gates ?? []).map((g) => {
    const localRec = readLocalGateRecord(ctx.cwd, g.id);
    return localRec ? { ...g, status: localRec.status } : g;
  });
  return okEnvelope({ gates }, { command: 'gates', runId, startedAt, dryRun: ctx.dryRun });
}

export async function cmdWait(
  ctx: EngineContext,
  args: { gateId: string; timeoutSeconds?: number }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'wait', runId, startedAt, dryRun: ctx.dryRun };
  const timeoutMs = (args.timeoutSeconds ?? 900) * 1000;
  const deadline = Date.now() + timeoutMs;

  const state = readState(ctx.cwd);
  const stateRef = state?.gates.find((g) => g.id === args.gateId);
  const localInitial = readLocalGateRecord(ctx.cwd, args.gateId);

  if (!stateRef && !localInitial) {
    return failedEnvelope('E_GATE_NOT_FOUND', `Gate "${args.gateId}" not found.`, baseOpts);
  }

  const updateStateGate = (status: LocalGateRecord['status']) => {
    const cur = readState(ctx.cwd);
    if (!cur) return;
    const ref = cur.gates.find((g) => g.id === args.gateId);
    if (!ref) return;
    const next = upsertGateRef(cur, {
      ...ref,
      status,
      updated_at: new Date().toISOString()
    });
    writeState(ctx.cwd, next);
  };

  const cloudToken = (ctx.secretStore ?? createSecretStore()).get('okship_cloud');
  const isCloud = Boolean(stateRef?.cloud_url && cloudToken && !localInitial);

  while (Date.now() < deadline) {
    if (isCloud) {
      try {
        const res = await (ctx.fetchImpl ?? fetch)(
          `${getDefaultCloudUrl(ctx)}/api/v1/gates/${encodeURIComponent(args.gateId)}`,
          { headers: { authorization: `Bearer ${cloudToken}` } }
        );
        if (res.ok) {
          const g = (await res.json()) as { status: LocalGateRecord['status']; id: string };
          if (g.status === 'approved') {
            updateStateGate('approved');
            emit(ctx, runId, 'gate.resolved', { data: { gate_id: g.id, status: 'approved' } });
            return okEnvelope(
              { gate_id: g.id, status: 'approved', source: 'cloud' },
              {
                ...baseOpts,
                next: [{ cmd: 'okship resume --json', why: 'Resume the paused command.', auto: true }]
              }
            );
          }
          if (g.status === 'denied') {
            updateStateGate('denied');
            return failedEnvelope('E_GATE_DENIED', 'Gate denied by human.', baseOpts);
          }
          if (g.status === 'expired') {
            updateStateGate('expired');
            return failedEnvelope('E_GATE_EXPIRED', 'Gate expired.', baseOpts);
          }
        }
      } catch {
        // retry polling
      }
    } else {
      const rec = readLocalGateRecord(ctx.cwd, args.gateId);
      if (rec) {
        if (rec.status === 'approved') {
          updateStateGate('approved');
          emit(ctx, runId, 'gate.resolved', { data: { gate_id: rec.id, status: 'approved' } });
          return okEnvelope(
            {
              gate_id: rec.id,
              status: 'approved',
              provider: rec.provider,
              source: 'local',
              input_value: rec.input_value
            },
            {
              ...baseOpts,
              next: [{ cmd: 'okship resume --json', why: 'Resume the paused command.', auto: true }]
            }
          );
        }
        if (rec.status === 'denied') {
          updateStateGate('denied');
          return failedEnvelope('E_GATE_DENIED', 'Gate denied by human.', baseOpts);
        }
        if (rec.status === 'expired' || Date.now() > Date.parse(rec.expires_at)) {
          updateStateGate('expired');
          return failedEnvelope('E_GATE_EXPIRED', 'Gate expired.', baseOpts);
        }
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  // Poll timeout != gate expiry: leave still-valid pending gates open so the user can still approve!
  const latestRec = readLocalGateRecord(ctx.cwd, args.gateId);
  const trulyExpired = latestRec
    ? Date.now() > Date.parse(latestRec.expires_at)
    : stateRef
      ? Date.now() > Date.parse(stateRef.expires_at)
      : false;

  if (trulyExpired) {
    updateStateGate('expired');
    return failedEnvelope('E_GATE_EXPIRED', `Gate ${args.gateId} expired.`, baseOpts);
  }

  return {
    envelope: {
      okship: '1',
      status: 'in_progress',
      command: 'wait',
      run_id: runId,
      data: {
        gate_id: args.gateId,
        status: 'pending',
        still_open: true,
        url: latestRec?.url ?? stateRef?.url ?? stateRef?.cloud_url,
        message: `Still waiting after ${args.timeoutSeconds ?? 900}s; gate remains open.`
      },
      gate: null,
      next: [
        {
          cmd: `okship wait ${args.gateId} --json`,
          why: 'Show the gate URL to the user and wait for them to confirm completion before polling again.',
          auto: false
        }
      ],
      warnings: [],
      error: null,
      meta: {
        duration_ms: Math.max(0, Date.now() - startedAt),
        cli_version: CLI_VERSION,
        dry_run: Boolean(ctx.dryRun)
      }
    },
    exitCode: EXIT_CODES.OK
  };
}

export async function cmdResume(ctx: EngineContext): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'resume', runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope('E_PROJECT_NOT_INITIALIZED', 'No .okship/state.json found.', baseOpts);
  }
  const pending = state.pending_resume;
  if (!pending) {
    return okEnvelope(
      { resumed: false, message: 'Nothing to resume.' },
      {
        ...baseOpts,
        next: [{ cmd: 'okship status --json', why: 'Inspect current project status.', auto: true }]
      }
    );
  }

  switch (pending.command) {
    case 'deploy':
      return cmdDeploy(ctx, {
        prod: Boolean(pending.args.prod),
        skipGithub: Boolean(pending.args.skipGithub)
      });
    case 'domain add':
      return cmdDomainAdd(ctx, { domain: String(pending.args.domain ?? '') });
    case 'billing.setup':
      return cmdBillingSetup(ctx, {
        name: typeof pending.args.name === 'string' ? pending.args.name : undefined,
        priceUsd: typeof pending.args.priceUsd === 'number' ? pending.args.priceUsd : undefined,
        interval: pending.args.interval as 'month' | 'year' | 'one_time' | undefined,
        domain: typeof pending.args.domain === 'string' ? pending.args.domain : undefined
      });
    case 'db.setup':
      return cmdDbSetup(ctx, {
        name: typeof pending.args.name === 'string' ? pending.args.name : undefined,
        region: typeof pending.args.region === 'string' ? pending.args.region : undefined
      });
    case 'doctor':
      state.pending_resume = null;
      writeState(ctx.cwd, state);
      return cmdDoctor(ctx);
    default:
      state.pending_resume = null;
      writeState(ctx.cwd, state);
      return okEnvelope({ resumed: false, cleared: pending.command }, baseOpts);
  }
}

export async function cmdStatus(ctx: EngineContext): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'status', runId, startedAt, dryRun: ctx.dryRun };
  const state = readState(ctx.cwd);
  if (!state) {
    return failedEnvelope('E_PROJECT_NOT_INITIALIZED', 'No .okship/state.json found.', baseOpts);
  }
  const latestAudit = readLatestAudit(ctx.cwd) as { score?: number; grade?: string } | null;
  const pendingGates = state.gates.filter((g) => g.status === 'pending');

  return okEnvelope(
    {
      project: state.project,
      brand: state.brand,
      template: state.template,
      steps: state.steps,
      resources: state.resources,
      pending_gates: pendingGates,
      latest_audit: latestAudit ? { score: latestAudit.score, grade: latestAudit.grade } : null,
      entitlement: FREE_ENTITLEMENT
    },
    baseOpts
  );
}

export async function cmdSchema(
  ctx: EngineContext,
  args?: { command?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'schema', runId, startedAt, dryRun: ctx.dryRun };
  const commands = args?.command
    ? COMMAND_SPECS.filter((c) => c.name === args.command)
    : COMMAND_SPECS;

  return okEnvelope(
    {
      protocol_version: '1',
      commands,
      exit_codes: EXIT_CODE_TABLE,
      error_codes: ERROR_CODE_LIST,
      schemas: args?.command ? undefined : buildAllJsonSchemas()
    },
    baseOpts
  );
}

export async function cmdExplain(
  ctx: EngineContext,
  args: { code: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'explain', runId, startedAt, dryRun: ctx.dryRun };
  const code = args.code.trim();

  if (/^\d+$/.test(code)) {
    const num = Number(code);
    const entry = EXIT_CODE_TABLE.find((e) => e.code === num);
    if (!entry) {
      return failedEnvelope('E_INPUT_UNKNOWN_ERROR', `Unknown exit code: ${code}`, baseOpts);
    }
    return okEnvelope({ kind: 'exit_code', ...entry }, baseOpts);
  }

  const def = getErrorDef(code);
  if (!def) {
    return failedEnvelope('E_INPUT_UNKNOWN_ERROR', `Unknown error code: ${code}`, baseOpts);
  }
  return okEnvelope({ kind: 'error_code', ...def }, baseOpts);
}

export async function cmdBilling(ctx: EngineContext): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  return okEnvelope(
    {
      entitlement: FREE_ENTITLEMENT,
      beta: true,
      waitlist_url: `${getDefaultCloudUrl(ctx)}/pricing`,
      pricing_json_url: `${getDefaultCloudUrl(ctx)}/pricing.json`
    },
    { command: 'billing', runId, startedAt, dryRun: ctx.dryRun }
  );
}

export async function cmdBillingSetup(
  ctx: EngineContext,
  args?: { name?: string; priceUsd?: number; interval?: 'month' | 'year' | 'one_time'; domain?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'billing setup', runId, startedAt, dryRun: ctx.dryRun };
  const store = ctx.secretStore ?? createSecretStore();
  const state = readState(ctx.cwd);
  const name = args?.name ?? `${state?.brand ?? state?.project ?? 'SaaS'} Pro`;
  const priceUsd = args?.priceUsd ?? 19;
  const interval: 'month' | 'year' | 'one_time' = args?.interval ?? 'month';
  const rawDomain = args?.domain ?? state?.resources.domain ?? 'example.com';
  const domain = rawDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const webhookUrl = `https://${domain}/api/webhooks/billing`;
  const webhookEvents = [
    'checkout.session.completed',
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
    'invoice.paid'
  ];

  if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
    return failedEnvelope('E_INPUT_INVALID_SLUG', 'price-usd must be a positive number.', {
      ...baseOpts,
      fix: 'Pass a valid amount such as --price-usd 19.'
    });
  }

  if (ctx.dryRun) {
    return okEnvelope(
      {
        provider: 'stripe',
        planned_product: name,
        planned_price_usd: priceUsd,
        planned_interval: interval,
        planned_webhook_url: webhookUrl,
        planned_events: webhookEvents,
        planned_env_keys: ['STRIPE_SECRET_KEY', 'STRIPE_PRICE_ID', 'STRIPE_WEBHOOK_SECRET']
      },
      baseOpts
    );
  }

  const stripeKey = store.get('stripe');
  if (!stripeKey) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: 'auth',
      provider: 'stripe',
      title: 'Connect your Stripe account',
      reason: 'okship needs a restricted Stripe secret key (products, prices, webhook_endpoints write) to auto-configure billing. Stored in your OS keychain — never in AI chat.',
      risk: 'medium',
      secretKey: 'stripe',
      action: 'connect.stripe'
    });
    if (state) {
      const nextState = upsertGateRef(state, {
        id: gate.id,
        type: gate.type,
        provider: gate.provider,
        status: 'pending',
        action: 'connect.stripe',
        url: gate.url,
        cloud_url: gate.cloud_url,
        expires_at: gate.expires_at,
        updated_at: new Date().toISOString()
      });
      nextState.pending_resume = {
        command: 'billing.setup',
        args: { name, priceUsd, interval, domain }
      };
      nextState.last_run_id = runId;
      writeState(ctx.cwd, nextState);
    }
    emit(ctx, runId, 'gate.opened', { step: 'connect.stripe', data: { gate_id: gate.id, url: gate.url } });
    return needsHumanEnvelope(gate, baseOpts, { provider: 'stripe', backend: store.backend() });
  }

  try {
    const stripe = createStripeAdapter(stripeKey, ctx.fetchImpl ?? fetch);
    const { product_id, price_id } = await stripe.createProductAndPrice({
      name,
      amountUsd: priceUsd,
      interval
    });
    const wh = await stripe.ensureWebhookEndpoint({
      url: webhookUrl,
      events: webhookEvents
    });
    const envUpdates: Record<string, string> = {
      STRIPE_SECRET_KEY: stripeKey,
      STRIPE_PRICE_ID: price_id
    };
    if (wh.secret) {
      envUpdates.STRIPE_WEBHOOK_SECRET = wh.secret;
    }
    const envKeysWritten = upsertEnvLocal(ctx.cwd, envUpdates, { overwrite: true });
    if (state) {
      state.steps['billing.setup'] = 'done';
      state.pending_resume = null;
      state.last_run_id = runId;
      writeState(ctx.cwd, state);
    }
    const warnings: string[] = [];
    if (!wh.created) {
      warnings.push(`Stripe webhook endpoint for ${webhookUrl} already exists; existing STRIPE_WEBHOOK_SECRET was left unchanged.`);
    }
    return okEnvelope(
      {
        provider: 'stripe',
        product_id,
        price_id,
        webhook_endpoint_id: wh.id,
        webhook_url: wh.url,
        webhook_created: wh.created,
        env_keys_written: envKeysWritten
      },
      {
        ...baseOpts,
        warnings,
        next: [
          {
            cmd: 'okship billing simulate --json',
            why: 'Verify your local /api/webhooks/billing route verifies HMAC and parses events.',
            auto: false
          }
        ]
      }
    );
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 0;
    return failedEnvelope(
      status === 429 || status >= 500 ? 'E_PROVIDER_UNAVAILABLE' : 'E_PROVIDER_REJECTED',
      (err as Error).message,
      { ...baseOpts, provider_message: (err as Error).message }
    );
  }
}

export async function cmdBillingSimulate(
  ctx: EngineContext,
  args?: { event?: string; url?: string; email?: string; userId?: string; provider?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'billing simulate', runId, startedAt, dryRun: ctx.dryRun };
  const provider = (args?.provider ?? 'stripe').toLowerCase();
  const eventType = args?.event ?? 'checkout.session.completed';
  const url = args?.url ?? 'http://127.0.0.1:3000/api/webhooks/billing';
  const email = args?.email ?? 'founder@example.com';

  if (!['stripe', 'lemonsqueezy', 'paddle', 'creem'].includes(provider)) {
    return failedEnvelope('E_INPUT_INVALID_SLUG', `Unsupported billing provider "${provider}".`, {
      ...baseOpts,
      fix: 'Use stripe, lemonsqueezy, paddle, or creem.'
    });
  }
  if (!isValidHttpUrl(url)) {
    return failedEnvelope('E_INPUT_INVALID_URL', `Invalid webhook URL "${url}".`, baseOpts);
  }

  const secretKeyName =
    provider === 'stripe'
      ? 'STRIPE_WEBHOOK_SECRET'
      : provider === 'lemonsqueezy'
        ? 'LEMONSQUEEZY_WEBHOOK_SECRET'
        : provider === 'paddle'
          ? 'PADDLE_WEBHOOK_SECRET'
          : 'CREEM_WEBHOOK_SECRET';
  const envLocal = loadEnvFile(path.join(ctx.cwd, '.env.local'));
  const secret = envLocal[secretKeyName] ?? process.env[secretKeyName];
  if (!secret) {
    return failedEnvelope(
      'E_PRECONDITION_FAILED',
      `${secretKeyName} is not set in .env.local or process environment.`,
      {
        ...baseOpts,
        fix: `Add ${secretKeyName} to .env.local (or run okship billing setup --json for Stripe).`
      }
    );
  }

  const suffix = crypto.randomBytes(6).toString('hex');
  const eventId = `evt_sim_${suffix}`;
  const subId = `sub_sim_${suffix}`;
  const custId = `cus_sim_${suffix}`;
  const nowSec = Math.floor(Date.now() / 1000);

  let payloadObj: Record<string, unknown>;
  if (provider === 'stripe') {
    if (eventType === 'customer.subscription.deleted') {
      payloadObj = {
        id: eventId,
        type: 'customer.subscription.deleted',
        data: { object: { id: subId, customer: custId, status: 'canceled', metadata: args?.userId ? { userId: args.userId } : {} } }
      };
    } else if (eventType === 'invoice.paid') {
      payloadObj = {
        id: eventId,
        type: 'invoice.paid',
        data: { object: { id: `in_sim_${suffix}`, customer: custId, customer_email: email, subscription: subId, amount_paid: 1900, currency: 'usd' } }
      };
    } else {
      payloadObj = {
        id: eventId,
        type: 'checkout.session.completed',
        data: {
          object: {
            id: `cs_sim_${suffix}`,
            subscription: subId,
            customer: custId,
            customer_email: email,
            client_reference_id: args?.userId,
            amount_total: 1900,
            currency: 'usd',
            metadata: args?.userId ? { userId: args.userId } : {}
          }
        }
      };
    }
  } else if (provider === 'lemonsqueezy') {
    const isCancel = eventType === 'customer.subscription.deleted' || eventType === 'subscription_cancelled';
    const isOrder = eventType === 'invoice.paid' || eventType === 'order_created';
    payloadObj = {
      meta: {
        event_name: isCancel ? 'subscription_cancelled' : isOrder ? 'order_created' : 'subscription_created',
        webhook_id: eventId,
        custom_data: args?.userId ? { user_id: args.userId } : {}
      },
      data: {
        id: isOrder ? `ord_sim_${suffix}` : subId,
        type: isOrder ? 'orders' : 'subscriptions',
        attributes: isOrder
          ? {
              customer_id: custId,
              user_email: email,
              total: 1900,
              currency: 'USD',
              status: 'paid'
            }
          : {
              customer_id: custId,
              user_email: email,
              variant_id: 'var_sim_pro',
              status: isCancel ? 'cancelled' : 'active',
              renews_at: new Date(Date.now() + 30 * 86400 * 1000).toISOString()
            }
      }
    };
  } else if (provider === 'paddle') {
    payloadObj = {
      event_id: eventId,
      event_type: eventType === 'customer.subscription.deleted' ? 'subscription.canceled' : 'subscription.activated',
      data: {
        id: subId,
        customer_id: custId,
        status: eventType === 'customer.subscription.deleted' ? 'canceled' : 'active',
        custom_data: args?.userId ? { userId: args.userId } : {}
      }
    };
  } else {
    payloadObj = {
      id: eventId,
      eventType: eventType === 'customer.subscription.deleted' ? 'subscription.canceled' : 'checkout.completed',
      object: {
        id: subId,
        subscription: subId,
        customer: { id: custId, email },
        metadata: args?.userId ? { userId: args.userId } : {}
      }
    };
  }

  const rawBody = JSON.stringify(payloadObj);
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (provider === 'stripe') {
    const sig = crypto.createHmac('sha256', secret).update(`${nowSec}.${rawBody}`).digest('hex');
    headers['stripe-signature'] = `t=${nowSec},v1=${sig}`;
  } else if (provider === 'lemonsqueezy') {
    const sig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    headers['x-signature'] = sig;
  } else if (provider === 'paddle') {
    const sig = crypto.createHmac('sha256', secret).update(`${nowSec}:${rawBody}`).digest('hex');
    headers['paddle-signature'] = `ts=${nowSec};h1=${sig}`;
  } else {
    const sig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    headers['creem-signature'] = sig;
  }

  if (ctx.dryRun) {
    return okEnvelope({ url, provider, event_type: eventType, signed: true, dry_run: true }, baseOpts);
  }

  try {
    const fetchImpl = ctx.fetchImpl ?? fetch;
    const res = await fetchImpl(url, { method: 'POST', headers, body: rawBody });
    const text = await res.text();
    let parsedResp: unknown = text;
    try {
      parsedResp = text ? JSON.parse(text) : null;
    } catch {
      parsedResp = text.slice(0, 500);
    }
    return okEnvelope(
      {
        url,
        provider,
        event_type: eventType,
        http_status: res.status,
        ok: res.ok,
        response: parsedResp
      },
      baseOpts
    );
  } catch (err) {
    return failedEnvelope('E_PROVIDER_UNAVAILABLE', `Failed to POST simulated webhook to ${url}: ${(err as Error).message}`, baseOpts);
  }
}

export async function cmdDbSetup(
  ctx: EngineContext,
  args?: { name?: string; region?: string }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'db setup', runId, startedAt, dryRun: ctx.dryRun };
  const store = ctx.secretStore ?? createSecretStore();
  const state = readState(ctx.cwd);
  const name = args?.name ?? state?.project ?? path.basename(ctx.cwd);

  if (ctx.dryRun) {
    return okEnvelope(
      {
        provider: 'neon',
        planned_project_name: name,
        planned_region: args?.region ?? 'default',
        planned_env_keys: ['DATABASE_URL']
      },
      baseOpts
    );
  }

  const neonKey = store.get('neon');
  if (!neonKey) {
    const gate = await createGate(ctx, {
      cwd: ctx.cwd,
      type: 'auth',
      provider: 'neon',
      title: 'Connect your Neon Postgres account',
      reason: 'okship needs a Neon API key to provision a database project and write DATABASE_URL into .env.local. Stored in your OS keychain — never in AI chat.',
      risk: 'medium',
      secretKey: 'neon',
      action: 'connect.neon'
    });
    if (state) {
      const nextState = upsertGateRef(state, {
        id: gate.id,
        type: gate.type,
        provider: gate.provider,
        status: 'pending',
        action: 'connect.neon',
        url: gate.url,
        cloud_url: gate.cloud_url,
        expires_at: gate.expires_at,
        updated_at: new Date().toISOString()
      });
      nextState.pending_resume = {
        command: 'db.setup',
        args: { name, region: args?.region }
      };
      nextState.last_run_id = runId;
      writeState(ctx.cwd, nextState);
    }
    emit(ctx, runId, 'gate.opened', { step: 'connect.neon', data: { gate_id: gate.id, url: gate.url } });
    return needsHumanEnvelope(gate, baseOpts, { provider: 'neon', backend: store.backend() });
  }

  try {
    const neon = createNeonAdapter(neonKey, ctx.fetchImpl ?? fetch);
    const created = await neon.createProject({ name, regionId: args?.region });
    const envKeysWritten = upsertEnvLocal(
      ctx.cwd,
      { DATABASE_URL: created.database_url },
      { overwrite: true }
    );
    if (state) {
      state.steps['db.setup'] = 'done';
      state.pending_resume = null;
      state.last_run_id = runId;
      writeState(ctx.cwd, state);
    }
    return okEnvelope(
      {
        provider: 'neon',
        project_id: created.project_id,
        name: created.name,
        env_keys_written: envKeysWritten
      },
      {
        ...baseOpts,
        next: [
          {
            cmd: 'npx drizzle-kit push',
            why: 'Push Better Auth & billing Drizzle schema to Neon.',
            auto: false
          }
        ]
      }
    );
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 0;
    return failedEnvelope(
      status === 429 || status >= 500 ? 'E_PROVIDER_UNAVAILABLE' : 'E_PROVIDER_REJECTED',
      (err as Error).message,
      { ...baseOpts, provider_message: (err as Error).message }
    );
  }
}

export async function cmdLogin(
  ctx: EngineContext,
  args?: { poll?: string; timeoutSeconds?: number }
): Promise<CommandOutcome> {
  const startedAt = Date.now();
  const runId = makeRunId();
  const baseOpts = { command: 'login', runId, startedAt, dryRun: ctx.dryRun };
  const cloudBase = getDefaultCloudUrl(ctx);
  const fetchImpl = ctx.fetchImpl ?? fetch;
  const store = ctx.secretStore ?? createSecretStore();

  if (args?.poll) {
    const timeoutMs = (args.timeoutSeconds ?? 300) * 1000;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        const res = await fetchImpl(`${cloudBase}/api/v1/device/token`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ device_code: args.poll })
        });
        const data = (await res.json()) as {
          access_token?: string;
          device_id?: string;
          error?: string;
        };
        if (res.ok && data.access_token) {
          store.set('okship_cloud', data.access_token);
          store.set('okship_cloud_url', cloudBase);
          return okEnvelope(
            {
              logged_in: true,
              cloud_url: cloudBase,
              device_id: data.device_id ?? null,
              backend: store.backend()
            },
            {
              ...baseOpts,
              next: [{ cmd: 'okship status --json', why: 'Inspect connected project status.', auto: true }]
            }
          );
        }
        if (data.error === 'access_denied') {
          return failedEnvelope('E_GATE_DENIED', 'Device authorization was denied.', baseOpts);
        }
        if (data.error === 'expired_token') {
          return failedEnvelope('E_GATE_EXPIRED', 'Device authorization code expired.', baseOpts);
        }
      } catch {
        // transient network error, continue polling
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
    return failedEnvelope('E_GATE_EXPIRED', 'Timed out waiting for device authorization.', baseOpts);
  }

  try {
    const res = await fetchImpl(`${cloudBase}/api/v1/device/code`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ device_name: `${process.platform}-${process.arch}` })
    });
    if (!res.ok) {
      let msg = `Cloud login endpoint returned HTTP ${res.status}.`;
      try {
        const errBody = (await res.json()) as { message?: string; error?: string };
        if (errBody.message) msg = errBody.message;
      } catch {
        // ignore
      }
      return failedEnvelope('E_PROVIDER_UNAVAILABLE', msg, {
        ...baseOpts,
        fix: 'Cloud approvals require OAuth to be enabled on okship cloud. Local gates (okship connect / okship deploy) work today without signing in.'
      });
    }
    const data = (await res.json()) as {
      device_code: string;
      user_code: string;
      verification_uri: string;
      expires_in: number;
    };
    const gate: Gate = {
      id: data.device_code,
      type: 'auth',
      provider: 'okship_cloud',
      title: 'Sign in to okship.vyrakit.com (optional phone approvals & receipts)',
      reason: `Enter code ${data.user_code} on okship.vyrakit.com to link this CLI device.`,
      risk: 'low',
      status: 'pending',
      cloud_url: data.verification_uri,
      user_code: data.user_code,
      expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
      wait_cmd: `okship login --poll ${data.device_code} --json`,
      resume_cmd: 'okship status --json',
      agent_instruction:
        'STOP and show verification_uri and user_code to the user verbatim FIRST. Wait for the user to reply before running wait_cmd — do NOT block on login --poll in the same turn. Do not ask for passwords or cookies.'
    };
    return needsHumanEnvelope(gate, baseOpts, {
      user_code: data.user_code,
      verification_uri: data.verification_uri
    });
  } catch (err) {
    return failedEnvelope('E_PROVIDER_UNAVAILABLE', (err as Error).message, {
      ...baseOpts,
      retry_after_s: 15
    });
  }
}

export { EXIT_CODES };

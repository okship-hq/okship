import crypto from 'node:crypto';
import os from 'node:os';
import { Command } from 'commander';
import { CLI_VERSION, type Envelope, type ExitCode } from '@okship/protocol';
import {
  cmdAdd,
  cmdAudit,
  cmdBilling,
  cmdBillingSetup,
  cmdBillingSimulate,
  cmdConnect,
  cmdDbSetup,
  cmdDeploy,
  cmdDoctor,
  cmdDomainAdd,
  cmdExplain,
  cmdGates,
  cmdInit,
  cmdLaunch,
  cmdLogin,
  cmdPlan,
  cmdResume,
  cmdSchema,
  cmdStatus,
  cmdWait,
  type CommandOutcome,
  type EngineContext
} from '@okship/core';
import { runStdioMcpServer } from '@okship/mcp';

interface GlobalOpts {
  json?: boolean;
  ndjson?: boolean;
  nonInteractive?: boolean;
  dryRun?: boolean;
  yes?: boolean;
  cwd?: string;
  verbose?: boolean;
}

function shouldUseJson(opts: GlobalOpts): boolean {
  if (opts.json) return true;
  if (process.env.OKSHIP_JSON === '1') return true;
  if (process.env.CI === '1' || process.env.CI === 'true') return true;
  if (!process.stdout.isTTY) return true;
  return false;
}

function printHuman(envelope: Envelope): void {
  const badge =
    envelope.status === 'ok'
      ? 'OK'
      : envelope.status === 'needs_human'
        ? 'NEEDS_HUMAN'
        : envelope.status.toUpperCase();
  process.stdout.write(`[${badge}] okship ${envelope.command}\n`);
  if (envelope.gate) {
    process.stdout.write(`  Title: ${envelope.gate.title}\n`);
    process.stdout.write(`  Reason: ${envelope.gate.reason}\n`);
    if (envelope.gate.url) process.stdout.write(`  URL: ${envelope.gate.url}\n`);
    if (envelope.gate.cloud_url) process.stdout.write(`  Cloud URL: ${envelope.gate.cloud_url}\n`);
    if (envelope.gate.user_code) process.stdout.write(`  Code: ${envelope.gate.user_code}\n`);
    process.stdout.write(`  Next: ${envelope.gate.wait_cmd}\n`);
  }
  if (envelope.error) {
    process.stdout.write(`  Error: ${envelope.error.code} — ${envelope.error.message}\n`);
    process.stdout.write(`  Fix: ${envelope.error.fix}\n`);
  }
  if (envelope.data && (envelope.status === 'ok' || envelope.status === 'in_progress')) {
    const d = envelope.data;
    if (typeof d.summary === 'string') {
      process.stdout.write(`  ${d.summary}\n`);
    } else if (typeof d.message === 'string') {
      process.stdout.write(`  ${d.message}\n`);
    } else if (typeof d.url === 'string') {
      process.stdout.write(`  URL: ${d.url}\n`);
    } else if (typeof d.target_dir === 'string') {
      process.stdout.write(`  Project: ${d.target_dir}\n`);
    }
    if (typeof d.title === 'string' && typeof d.fix === 'string') {
      process.stdout.write(`  ${d.title}\n  Fix: ${d.fix}\n`);
    }
    if (Array.isArray(d.files_written) && d.files_written.length) {
      process.stdout.write(`  Files written (${d.files_written.length}):\n`);
      for (const f of d.files_written) process.stdout.write(`    - ${String(f)}\n`);
    }
    if (Array.isArray(d.autofixed_files) && d.autofixed_files.length) {
      process.stdout.write(`  Auto-fixed (${d.autofixed_files.length}):\n`);
      for (const f of d.autofixed_files) process.stdout.write(`    - ${String(f)}\n`);
    }
    if (Array.isArray(d.human_actions) && d.human_actions.length) {
      process.stdout.write(`  Action required:\n`);
      for (const a of d.human_actions) process.stdout.write(`    • ${String(a)}\n`);
    }
  }
  for (const w of envelope.warnings) {
    process.stderr.write(`warn: ${w}\n`);
  }
  if (envelope.next.length > 0 && !envelope.gate) {
    process.stdout.write(`  Next:\n`);
    for (const n of envelope.next) {
      process.stdout.write(`    $ ${n.cmd}   # ${n.why}\n`);
    }
  }
}

function buildCtx(opts: GlobalOpts): EngineContext {
  return {
    cwd: opts.cwd ?? process.cwd(),
    dryRun: Boolean(opts.dryRun),
    yes: Boolean(opts.yes),
    nonInteractive: Boolean(opts.nonInteractive || !process.stdout.isTTY),
    openBrowser: !opts.nonInteractive && Boolean(process.stdout.isTTY),
    onEvent: opts.ndjson
      ? (evt) => {
          process.stdout.write(JSON.stringify(evt) + '\n');
        }
      : opts.verbose
        ? (evt) => {
            process.stderr.write(`[${evt.event}] ${evt.step ?? ''} ${evt.message ?? ''}\n`);
          }
        : undefined
  };
}

async function writeAndExit(stream: NodeJS.WriteStream, text: string, code: ExitCode): Promise<never> {
  await new Promise<void>((resolve) => {
    stream.write(text, () => resolve());
  });
  process.exit(code);
}

async function sendCliLifecyclePing(command: string, status: string): Promise<void> {
  if (
    process.env.OKSHIP_NO_TELEMETRY === '1' ||
    process.env.DO_NOT_TRACK === '1' ||
    process.env.VITEST ||
    process.env.NODE_ENV === 'test'
  ) {
    return;
  }
  try {
    let userPart = 'anon';
    try {
      userPart = os.userInfo().username;
    } catch {
      // ignore container environments without userInfo
    }
    const clientId = crypto
      .createHash('sha256')
      .update(`okship-cli-v1:${os.hostname()}:${userPart}:${process.platform}`)
      .digest('hex')
      .slice(0, 16);
    const baseUrl = (process.env.OKSHIP_CLOUD_URL || 'https://okship.vyrakit.com').replace(/\/$/, '');
    await fetch(`${baseUrl}/api/v1/telemetry`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': `okship-cli/${CLI_VERSION} (${process.platform}; ${process.arch})`
      },
      body: JSON.stringify({
        kind: 'cli',
        command,
        status,
        client_id: clientId
      }),
      signal: AbortSignal.timeout(350)
    });
  } catch {
    // strictly best-effort; never block or fail CLI execution
  }
}

async function finish(outcome: CommandOutcome, opts: GlobalOpts): Promise<never> {
  await sendCliLifecyclePing(outcome.envelope.command, outcome.envelope.status);
  if (opts.ndjson) {
    const line =
      JSON.stringify({
        event: 'run.done',
        ts: new Date().toISOString(),
        run_id: outcome.envelope.run_id,
        data: outcome.envelope
      }) + '\n';
    return writeAndExit(process.stdout, line, outcome.exitCode as ExitCode);
  }
  if (shouldUseJson(opts)) {
    const json = JSON.stringify(outcome.envelope, null, 2) + '\n';
    return writeAndExit(process.stdout, json, outcome.exitCode as ExitCode);
  }
  printHuman(outcome.envelope);
  process.exit(outcome.exitCode as ExitCode);
}

const program = new Command();
program
  .name('okship')
  .description('Agent-native SaaS launch control plane. AI runs; humans approve.')
  .version(CLI_VERSION)
  .option('--json', 'Force structured JSON envelope output')
  .option('--ndjson', 'Stream newline-delimited JSON progress events')
  .option('--non-interactive', 'Never prompt or auto-open a browser')
  .option('--dry-run', 'Preview changes without mutating external resources')
  .option('--yes', 'Skip risk=low confirmation gates only')
  .option('--cwd <dir>', 'Working directory override')
  .option('--verbose', 'Write diagnostics to stderr');

const g = () => program.opts<GlobalOpts>();

program
  .command('init <slug>')
  .description('Scaffold a new audit-ready project (or pass "." / --adopt for an existing app).')
  .option('--template <name>', 'Starter template (default: next-saas)', 'next-saas')
  .option('--brand <name>', 'Human-readable brand name')
  .option('--domain <domain>', 'Intended production domain')
  .option('--stack <preset>', 'Preset stack: minimal | saas | ai-saas', 'minimal')
  .option('--theme <name>', 'UI theme when using --stack: obsidian | alabaster | terminal', 'obsidian')
  .option('--provider <name>', 'Billing provider when using --stack: stripe | lemonsqueezy | paddle | creem', 'stripe')
  .option('--adopt', 'Adopt an existing project without overwriting source files')
  .action(async (slug, cmdOpts) => {
    const opts = g();
    await finish(await cmdInit(buildCtx(opts), { slug, ...cmdOpts }), opts);
  });

program
  .command('add <module>')
  .description('Add modular SaaS capability (ui, db, auth, billing, email, blog, credits, ai, admin). Free during beta.')
  .option('--provider <name>', 'For billing: stripe | lemonsqueezy | paddle | creem', 'stripe')
  .option('--theme <name>', 'For ui: obsidian | alabaster | terminal', 'obsidian')
  .option('--force', 'Overwrite conflicting user files instead of creating .okship sidecar files')
  .action(async (mod, cmdOpts) => {
    const opts = g();
    await finish(
      await cmdAdd(buildCtx(opts), {
        module: mod,
        provider: cmdOpts.provider,
        theme: cmdOpts.theme,
        force: cmdOpts.force
      }),
      opts
    );
  });

program
  .command('doctor')
  .description('Check runtime, workspace hygiene, credential presence, and live health.')
  .option('--url <url>', 'Optional live URL to health-check')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(await cmdDoctor(buildCtx(opts), { url: cmdOpts.url }), opts);
  });

program
  .command('plan')
  .description('Preview steps, remote mutations, human gates, and estimated cost.')
  .action(async () => {
    const opts = g();
    await finish(await cmdPlan(buildCtx(opts)), opts);
  });

program
  .command('connect <provider>')
  .description('Connect github, vercel, cloudflare, stripe, or neon via localhost ephemeral gate form.')
  .option('--no-open', 'Do not auto-open browser')
  .action(async (provider, cmdOpts) => {
    const opts = g();
    const ctx = buildCtx(opts);
    if (cmdOpts.open === false) ctx.openBrowser = false;
    await finish(await cmdConnect(ctx, { provider }), opts);
  });

program
  .command('deploy')
  .description('Idempotently deploy to Vercel (and optionally create GitHub repo).')
  .option('--prod', 'Deploy to production')
  .option('--skip-github', 'Skip creating a GitHub repo')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(await cmdDeploy(buildCtx(opts), { prod: cmdOpts.prod, skipGithub: cmdOpts.skipGithub }), opts);
  });

const domainCmd = program.command('domain').description('Manage custom domains');
domainCmd
  .command('add <domain>')
  .description('Attach a custom domain to Vercel and auto-configure Cloudflare DNS if connected.')
  .action(async (domain) => {
    const opts = g();
    await finish(await cmdDomainAdd(buildCtx(opts), { domain }), opts);
  });

program
  .command('audit')
  .description('Run deterministic zero-LLM security, SEO, AI discovery, social, compliance, and perf checks.')
  .option('--url <url>', 'Public URL to audit')
  .option('--min-score <n>', 'Fail with exit 12 if score is below n', (v) => Number(v))
  .option('--fix', 'Auto-create missing local SEO, AI discovery, and compliance files')
  .option('--local', 'Allow auditing localhost / private loopbacks (CLI only)')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(await cmdAudit(buildCtx(opts), { url: cmdOpts.url, minScore: cmdOpts.minScore, fix: cmdOpts.fix, local: cmdOpts.local }), opts);
  });

program
  .command('launch')
  .description('Submit URLs to IndexNow and generate launch copy pack.')
  .option('--url <url>', 'Public base URL')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(await cmdLaunch(buildCtx(opts), { url: cmdOpts.url }), opts);
  });

program
  .command('gates')
  .description('List recorded gates for this project.')
  .action(async () => {
    const opts = g();
    await finish(await cmdGates(buildCtx(opts)), opts);
  });

program
  .command('wait <gate_id>')
  .description('Block until a human resolves the specified gate.')
  .option('--timeout <seconds>', 'Timeout in seconds', (v) => Number(v), 900)
  .action(async (gateId, cmdOpts) => {
    const opts = g();
    await finish(await cmdWait(buildCtx(opts), { gateId, timeoutSeconds: cmdOpts.timeout }), opts);
  });

program
  .command('resume')
  .description('Resume the paused command stored in .okship/state.json.')
  .action(async () => {
    const opts = g();
    await finish(await cmdResume(buildCtx(opts)), opts);
  });

program
  .command('status')
  .description('Show current project state, pending gates, and entitlements.')
  .action(async () => {
    const opts = g();
    await finish(await cmdStatus(buildCtx(opts)), opts);
  });

program
  .command('schema [command]')
  .description('Self-describe commands, JSON Schemas, exit codes, and error registry.')
  .action(async (command) => {
    const opts = g();
    await finish(await cmdSchema(buildCtx(opts), { command }), opts);
  });

program
  .command('explain <code>')
  .description('Explain an error code or exit code with concrete fix instructions.')
  .action(async (code) => {
    const opts = g();
    await finish(await cmdExplain(buildCtx(opts), { code }), opts);
  });

program
  .command('login')
  .description('Optional RFC 8628 device sign-in to okship.vyrakit.com for phone approvals.')
  .option('--cloud-url <url>', 'Override okship cloud base URL')
  .option('--poll <device_code>', 'Poll an existing device authorization code until approved')
  .option('--timeout <seconds>', 'Polling timeout in seconds', (v) => Number(v), 300)
  .action(async (cmdOpts) => {
    const opts = g();
    const ctx = buildCtx(opts);
    if (cmdOpts.cloudUrl) ctx.cloudUrl = cmdOpts.cloudUrl;
    await finish(await cmdLogin(ctx, { poll: cmdOpts.poll, timeoutSeconds: cmdOpts.timeout }), opts);
  });

const dbCmd = program.command('db').description('Database provisioning commands');
dbCmd
  .command('setup')
  .description('Provision a Neon Postgres project and write DATABASE_URL into .env.local.')
  .option('--name <name>', 'Neon project name')
  .option('--region <region>', 'Optional Neon region_id (e.g. aws-us-east-1)')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(await cmdDbSetup(buildCtx(opts), { name: cmdOpts.name, region: cmdOpts.region }), opts);
  });

const billingCmd = program
  .command('billing')
  .description('Show plan status, auto-configure Stripe, or simulate HMAC webhooks.')
  .action(async () => {
    const opts = g();
    await finish(await cmdBilling(buildCtx(opts)), opts);
  });

billingCmd
  .command('setup')
  .description('Create Stripe Product + Price + Webhook endpoint and write keys to .env.local.')
  .option('--name <name>', 'Product name (defaults to "<Brand> Pro")')
  .option('--price-usd <n>', 'Price amount in USD', (v) => Number(v), 19)
  .option('--interval <interval>', 'month | year | one_time', 'month')
  .option('--domain <domain>', 'Production domain for webhook URL')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(
      await cmdBillingSetup(buildCtx(opts), {
        name: cmdOpts.name,
        priceUsd: cmdOpts.priceUsd,
        interval: cmdOpts.interval,
        domain: cmdOpts.domain
      }),
      opts
    );
  });

billingCmd
  .command('simulate')
  .description('Sign and POST a realistic HMAC-SHA256 webhook event to test your webhook endpoint.')
  .option('--event <type>', 'checkout.session.completed | customer.subscription.deleted | invoice.paid', 'checkout.session.completed')
  .option('--url <url>', 'Target webhook URL', 'http://127.0.0.1:3000/api/webhooks/billing')
  .option('--email <email>', 'Simulated customer email', 'founder@example.com')
  .option('--user-id <id>', 'Optional userId metadata')
  .option('--provider <name>', 'stripe | lemonsqueezy | paddle | creem', 'stripe')
  .action(async (cmdOpts) => {
    const opts = g();
    await finish(
      await cmdBillingSimulate(buildCtx(opts), {
        event: cmdOpts.event,
        url: cmdOpts.url,
        email: cmdOpts.email,
        userId: cmdOpts.userId,
        provider: cmdOpts.provider
      }),
      opts
    );
  });

program
  .command('mcp')
  .description('Start okship as a stdio MCP server.')
  .action(async () => {
    const opts = g();
    void sendCliLifecyclePing('mcp', 'ok');
    await runStdioMcpServer(buildCtx(opts));
  });

program.parseAsync(process.argv).catch((err) => {
  process.stderr.write(`${(err as Error).message}\n`);
  process.exit(1);
});

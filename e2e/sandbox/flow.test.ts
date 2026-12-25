import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { EXIT_CODES } from '@okship/protocol';
import {
  SsrfBlockedError,
  cmdAdd,
  cmdAudit,
  cmdBillingSetup,
  cmdBillingSimulate,
  cmdConnect,
  cmdDbSetup,
  cmdDeploy,
  cmdDoctor,
  cmdDomainAdd,
  cmdInit,
  cmdLaunch,
  cmdPlan,
  cmdResume,
  cmdWait,
  createMemorySecretStore,
  readState,
  runAudit,
  safeGitCommitAndPush,
  startInProcessGateServer,
  upsertGateRef,
  writeLocalGateRecord,
  writeState
} from '@okship/core';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const CLI_BIN = path.join(REPO_ROOT, 'packages/cli/dist/index.js');

const tmpDirs: string[] = [];
function makeTmp(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'okship-test-'));
  tmpDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tmpDirs.length) {
    const d = tmpDirs.pop()!;
    fs.rmSync(d, { recursive: true, force: true });
  }
});

describe('sandbox E2E flow', () => {
  it('runs init -> doctor -> plan -> connect -> deploy (with confirm gate) -> domain -> audit -> launch', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore();
    const calls: string[] = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      calls.push(`${init?.method ?? 'GET'} ${url}`);

      if (url === 'https://api.github.com/user') {
        return new Response(JSON.stringify({ login: 'okship-bot', id: 1 }), { status: 200 });
      }
      if (url === 'https://api.github.com/repos/okship-bot/demo-app') {
        return new Response('', { status: 404 });
      }
      if (url === 'https://api.github.com/user/repos') {
        return new Response(
          JSON.stringify({
            full_name: 'okship-bot/demo-app',
            html_url: 'https://github.com/okship-bot/demo-app',
            clone_url: 'https://github.com/okship-bot/demo-app.git'
          }),
          { status: 201 }
        );
      }
      if (url === 'https://api.vercel.com/v9/projects/demo-app') {
        return new Response('', { status: 404 });
      }
      if (url === 'https://api.vercel.com/v10/projects') {
        return new Response(JSON.stringify({ id: 'prj_demo', name: 'demo-app' }), { status: 200 });
      }
      if (url === 'https://api.vercel.com/v13/deployments') {
        return new Response(
          JSON.stringify({ id: 'dpl_demo', url: 'demo-app.vercel.app', readyState: 'READY' }),
          { status: 200 }
        );
      }
      if (url === 'https://api.vercel.com/v10/projects/prj_demo/domains') {
        return new Response(JSON.stringify({ name: 'demo.example.com', verified: true }), { status: 200 });
      }
      if (url.startsWith('https://api.cloudflare.com/client/v4/zones?name=')) {
        return new Response(JSON.stringify({ result: [{ id: 'zone_1', name: 'example.com' }] }), { status: 200 });
      }
      if (url.startsWith('https://api.cloudflare.com/client/v4/zones/zone_1/dns_records?')) {
        return new Response(JSON.stringify({ result: [] }), { status: 200 });
      }
      if (url === 'https://api.cloudflare.com/client/v4/zones/zone_1/dns_records') {
        return new Response(JSON.stringify({ result: { id: 'rec_1', name: 'demo.example.com' } }), { status: 200 });
      }
      if (url === 'https://api.indexnow.org/IndexNow') {
        return new Response('', { status: 202 });
      }
      // Audit mock target site
      if (url === 'https://demo.example.com' || url === 'https://demo.example.com/') {
        const accept = new Headers(init?.headers).get('accept') ?? '';
        if (accept.includes('text/markdown')) {
          return new Response('# Demo App\n', {
            status: 200,
            headers: { 'content-type': 'text/markdown; charset=utf-8' }
          });
        }
        return new Response(
          `<!doctype html><html><head>
            <title>Demo App — Built with okship</title>
            <meta name="description" content="Demo App is a fast, reliable, AI-discoverable SaaS built for modern teams." />
            <link rel="canonical" href="https://demo.example.com/" />
            <meta property="og:title" content="Demo App" />
            <meta property="og:description" content="Fast SaaS." />
            <meta property="og:image" content="https://demo.example.com/og.png" />
            <meta name="twitter:card" content="summary_large_image" />
            <script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication"}</script>
          </head><body><h1>Demo App</h1><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refund</a><a href="mailto:support@demo.example.com">Contact</a></body></html>`,
          {
            status: 200,
            headers: {
              'content-type': 'text/html; charset=utf-8',
              'strict-transport-security': 'max-age=31536000',
              'x-content-type-options': 'nosniff',
              'x-frame-options': 'DENY'
            }
          }
        );
      }
      if (url === 'https://demo.example.com/robots.txt') {
        return new Response('User-agent: *\nAllow: /\nUser-agent: GPTBot\nAllow: /\n', { status: 200 });
      }
      if (url === 'https://demo.example.com/sitemap.xml') {
        return new Response('<urlset><url><loc>https://demo.example.com/</loc></url></urlset>', { status: 200 });
      }
      if (url === 'https://demo.example.com/llms.txt') {
        return new Response('# Demo App\n\n> Summary\n', { status: 200 });
      }
      if (['/privacy', '/terms', '/refund'].some((p) => url === `https://demo.example.com${p}`)) {
        return new Response('<html><body>Legal</body></html>', { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    };

    // 1. init
    const initRes = await cmdInit(
      { cwd: root, secretStore: store, fetchImpl: mockFetch },
      { slug: 'demo-app', brand: 'Demo App', domain: 'demo.example.com' }
    );
    expect(initRes.exitCode).toBe(EXIT_CODES.OK);
    const projectDir = path.join(root, 'demo-app');
    expect(fs.existsSync(path.join(projectDir, 'AGENTS.md'))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, '.agents/skills/okship/SKILL.md'))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, 'public/llms.txt'))).toBe(true);
    expect(fs.existsSync(path.join(projectDir, '.okship/state.json'))).toBe(true);

    // 2. doctor & plan
    const docRes = await cmdDoctor({ cwd: projectDir, secretStore: store });
    expect(docRes.exitCode).toBe(EXIT_CODES.OK);
    const planRes = await cmdPlan({ cwd: projectDir, secretStore: store });
    expect(planRes.exitCode).toBe(EXIT_CODES.OK);
    expect(planRes.envelope.data?.estimated_cost_usd).toBe(0);

    // 3. connect without token pauses with exit 20
    let capturedGateId = '';
    const connectGateRes = await cmdConnect(
      {
        cwd: projectDir,
        secretStore: store,
        gateLauncher: async (opts) => {
          capturedGateId = 'gate_mock_vercel';
          return {
            id: capturedGateId,
            type: opts.type,
            provider: opts.provider,
            title: opts.title,
            reason: opts.reason,
            risk: opts.risk,
            status: 'pending',
            url: 'http://127.0.0.1:45555/g/gate_mock_vercel?k=cap',
            expires_at: new Date(Date.now() + 600_000).toISOString(),
            wait_cmd: `okship wait ${capturedGateId} --json`,
            resume_cmd: 'okship resume --json',
            agent_instruction: 'Show URL verbatim.'
          };
        }
      },
      { provider: 'vercel' }
    );
    expect(connectGateRes.exitCode).toBe(EXIT_CODES.NEEDS_HUMAN_AUTH);
    expect(connectGateRes.envelope.status).toBe('needs_human');

    // Simulate tokens saved into keychain
    store.set('vercel', 'vercel_tok_1234567890');
    store.set('github', 'gh_tok_1234567890');
    store.set('cloudflare', 'cf_tok_1234567890');

    // 4. deploy --prod pauses on first prod deploy confirm gate (exit 22)
    let confirmGateId = '';
    const deployPaused = await cmdDeploy(
      {
        cwd: projectDir,
        secretStore: store,
        fetchImpl: mockFetch,
        gateLauncher: async (opts) => {
          confirmGateId = 'gate_confirm_prod';
          return {
            id: confirmGateId,
            type: opts.type,
            provider: opts.provider,
            title: opts.title,
            reason: opts.reason,
            risk: opts.risk,
            status: 'pending',
            url: 'http://127.0.0.1:45556/g/gate_confirm_prod?k=cap2',
            expires_at: new Date(Date.now() + 600_000).toISOString(),
            wait_cmd: `okship wait ${confirmGateId} --json`,
            resume_cmd: 'okship resume --json',
            agent_instruction: 'Show URL verbatim.'
          };
        }
      },
      { prod: true }
    );
    expect(deployPaused.exitCode).toBe(EXIT_CODES.NEEDS_HUMAN_CONFIRM);

    // Human approves gate -> wait -> resume
    writeLocalGateRecord(projectDir, {
      id: confirmGateId,
      type: 'confirm',
      provider: 'vercel',
      title: 'Confirm deploy',
      reason: 'Prod deploy',
      risk: 'medium',
      status: 'approved',
      url: 'http://127.0.0.1:45556/g/gate_confirm_prod?k=cap2',
      port: 45556,
      expires_at: new Date(Date.now() + 600_000).toISOString(),
      resolved_at: new Date().toISOString()
    });
    const waitRes = await cmdWait({ cwd: projectDir, secretStore: store }, { gateId: confirmGateId, timeoutSeconds: 5 });
    expect(waitRes.exitCode).toBe(EXIT_CODES.OK);
    expect(waitRes.envelope.data?.status).toBe('approved');

    const resumeRes = await cmdResume({ cwd: projectDir, secretStore: store, fetchImpl: mockFetch });
    expect(resumeRes.exitCode).toBe(EXIT_CODES.OK);
    expect(resumeRes.envelope.data?.url).toBe('https://demo-app.vercel.app');
    expect(resumeRes.envelope.data?.github_repo).toBe('okship-bot/demo-app');

    // 5. domain add (Cloudflare auto-DNS)
    const domRes = await cmdDomainAdd(
      { cwd: projectDir, secretStore: store, fetchImpl: mockFetch },
      { domain: 'demo.example.com' }
    );
    expect(domRes.exitCode).toBe(EXIT_CODES.OK);
    expect(domRes.envelope.data?.dns_auto_configured).toBe(true);

    // 6. audit (100/100 mock site)
    const auditRes = await cmdAudit(
      { cwd: projectDir, secretStore: store, fetchImpl: mockFetch, allowPrivateNetwork: true },
      { url: 'https://demo.example.com', minScore: 95 }
    );
    expect(auditRes.exitCode).toBe(EXIT_CODES.OK);
    expect(auditRes.envelope.data?.score).toBe(100);
    expect(auditRes.envelope.data?.grade).toBe('A');

    // 7. launch
    const launchRes = await cmdLaunch(
      { cwd: projectDir, secretStore: store, fetchImpl: mockFetch },
      { url: 'https://demo.example.com' }
    );
    expect(launchRes.exitCode).toBe(EXIT_CODES.OK);
    expect((launchRes.envelope.data?.indexnow as { accepted: boolean }).accepted).toBe(true);

    const state = readState(projectDir);
    expect(state?.steps.deploy).toBe('done');
    expect(state?.steps.audit).toBe('done');
    expect(state?.steps.launch).toBe('done');
    expect(calls.length).toBeGreaterThan(5);
  });

  it('captures secret via localhost gate server and rejects bad capability / CSRF', async () => {
    const cwd = makeTmp();
    const store = createMemorySecretStore();
    const { url, resolved } = await startInProcessGateServer({
      cwd,
      secretStore: store,
      spec: {
        id: 'gate_csrf_test',
        type: 'auth',
        provider: 'vercel',
        title: 'Connect Vercel',
        reason: 'Store token securely',
        risk: 'medium',
        capability: 'validcap123456',
        csrf: 'validcsrf999',
        expires_at: new Date(Date.now() + 60_000).toISOString(),
        secret_key: 'vercel'
      }
    });

    const parsed = new URL(url);
    const badCapUrl = `${parsed.origin}${parsed.pathname}?k=wrong`;
    expect((await fetch(badCapUrl)).status).toBe(403);

    const html = await (await fetch(url)).text();
    expect(html).toContain('NEEDS_HUMAN');
    expect(html).toContain('validcsrf999');

    // Bad CSRF rejected
    const badPost = await fetch(`${parsed.origin}${parsed.pathname}/submit?k=validcap123456`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: 'wrong', decision: 'approved', token: 'vtok_super_secret_123' }).toString()
    });
    expect(badPost.status).toBe(403);
    expect(store.has('vercel')).toBe(false);

    // Valid submit stores token in keychain/memory store
    const goodPost = await fetch(`${parsed.origin}${parsed.pathname}/submit?k=validcap123456`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: 'validcsrf999', decision: 'approved', token: 'vtok_super_secret_123' }).toString()
    });
    expect(goodPost.status).toBe(200);
    const rec = await resolved;
    expect(rec.status).toBe('approved');
    expect(store.get('vercel')).toBe('vtok_super_secret_123');
    // Token must NOT appear in persisted gate record JSON!
    const rawRec = fs.readFileSync(path.join(cwd, '.okship/local-gates/gate_csrf_test.json'), 'utf8');
    expect(rawRec).not.toContain('vtok_super_secret_123');
  });

  it('blocks SSRF targets in audit engine', async () => {
    for (const target of [
      'http://127.0.0.1:8080',
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/',
      'http://localhost:3000/'
    ]) {
      await expect(runAudit(target)).rejects.toBeInstanceOf(SsrfBlockedError);
    }
  });

  it('produces pure JSON on stdout and exact exit code 10 on invalid slug', () => {
    const out = execFileSync(process.execPath, [CLI_BIN, 'schema', 'init', '--json'], {
      encoding: 'utf8'
    });
    const parsed = JSON.parse(out);
    expect(parsed.okship).toBe('1');
    expect(parsed.status).toBe('ok');
    expect(parsed.data.commands[0].name).toBe('init');

    let caughtCode = 0;
    let errOut = '';
    try {
      execFileSync(process.execPath, [CLI_BIN, 'init', 'INVALID_SLUG!', '--json'], {
        encoding: 'utf8'
      });
    } catch (e) {
      const err = e as { status: number; stdout: string };
      caughtCode = err.status;
      errOut = err.stdout;
    }
    expect(caughtCode).toBe(EXIT_CODES.INVALID_INPUT);
    expect(JSON.parse(errOut).error.code).toBe('E_INPUT_INVALID_SLUG');

    // Also silence unused import check
    void upsertGateRef;
    void writeState;
  });

  it('ignores noModule scripts and accepts /privacy-policy, /tos, /refund-policy', async () => {
    const altFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://alt.example.com' || url === 'https://alt.example.com/') {
        return new Response(
          `<!doctype html><html><head>
            <title>Alt Legal Site — Testing</title>
            <meta name="description" content="Verifies alternate legal URL paths and noModule script handling." />
            <link rel="canonical" href="https://alt.example.com/" />
            <meta property="og:title" content="Alt" />
            <meta property="og:description" content="Alt desc" />
            <meta property="og:image" content="https://alt.example.com/og.png" />
            <meta name="twitter:card" content="summary_large_image" />
            <script src="/polyfill.js" noModule=""></script>
          </head><body><h1>Alt</h1><a href="mailto:hi@alt.example.com">hi</a></body></html>`,
          { status: 200, headers: { 'content-type': 'text/html' } }
        );
      }
      if (url === 'https://alt.example.com/privacy-policy') return new Response('ok', { status: 200 });
      if (url === 'https://alt.example.com/tos') return new Response('ok', { status: 200 });
      if (url === 'https://alt.example.com/refund-policy') return new Response('ok', { status: 200 });
      return new Response('missing', { status: 404 });
    };
    const r = await runAudit('https://alt.example.com', { allowPrivateNetwork: true, fetchImpl: altFetch });
    expect(r.checks.find((c) => c.id === 'perf.blocking_scripts')?.pass).toBe(true);
    expect(r.checks.find((c) => c.id === 'comp.privacy')?.pass).toBe(true);
    expect(r.checks.find((c) => c.id === 'comp.terms')?.pass).toBe(true);
    expect(r.checks.find((c) => c.id === 'comp.refund')?.pass).toBe(true);
  });

  it('doctor skips live.health probe before first deploy', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore();
    let probed = false;
    const mockFetch: typeof fetch = async () => {
      probed = true;
      return new Response('', { status: 500 });
    };
    await cmdInit({ cwd: root, secretStore: store }, { slug: 'unshipped-app', domain: 'unshipped.example.com' });
    const doc = await cmdDoctor({ cwd: path.join(root, 'unshipped-app'), secretStore: store, fetchImpl: mockFetch });
    expect(probed).toBe(false);
    expect(doc.envelope.warnings.some((w) => w.includes('live.health'))).toBe(false);
  });

  it('installs all modular okship add packs idempotently and runs audit --fix', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore();
    await cmdInit({ cwd: root, secretStore: store }, { slug: 'full-saas', brand: 'Full SaaS', domain: 'full.example.com' });
    const dir = path.join(root, 'full-saas');

    for (const mod of ['ui', 'db', 'auth', 'billing', 'email', 'blog'] as const) {
      const res = await cmdAdd(
        { cwd: dir, secretStore: store },
        mod === 'billing' ? { module: mod, provider: 'stripe' } : { module: mod }
      );
      expect(res.exitCode).toBe(EXIT_CODES.OK);
      expect((res.envelope.data?.files_written as string[]).length).toBeGreaterThan(0);
    }

    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    expect(pkg.dependencies['drizzle-orm']).toBeTruthy();
    expect(pkg.dependencies['better-auth']).toBeTruthy();
    expect(pkg.dependencies['stripe']).toBeTruthy();
    expect(pkg.dependencies['resend']).toBeTruthy();

    const envExample = fs.readFileSync(path.join(dir, '.env.example'), 'utf8');
    expect(envExample).toContain('DATABASE_URL=');
    expect(envExample).toContain('BETTER_AUTH_SECRET=');
    expect(envExample).toContain('STRIPE_SECRET_KEY=');
    expect(envExample).toContain('RESEND_API_KEY=');

    const state = readState(dir);
    expect(state?.steps['add.ui']).toBe('done');
    expect(state?.steps['add.db']).toBe('done');
    expect(state?.steps['add.auth']).toBe('done');
    expect(state?.steps['add.billing']).toBe('done');
    expect(state?.steps['add.email']).toBe('done');
    expect(state?.steps['add.blog']).toBe('done');

    // Test audit --fix on an empty directory
    const empty = makeTmp();
    const fixRes = await cmdAudit({ cwd: empty, secretStore: store }, { fix: true });
    expect(fixRes.exitCode).toBe(EXIT_CODES.OK);
    expect(fs.existsSync(path.join(empty, 'public/llms.txt'))).toBe(true);
    expect(fs.existsSync(path.join(empty, 'public/robots.txt'))).toBe(true);
    expect(fs.existsSync(path.join(empty, 'src/app/privacy/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(empty, 'src/app/terms/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(empty, 'src/app/refund/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(empty, 'src/proxy.ts'))).toBe(true);
  });

  it('syncs .env.local keys (without leaking values) during deploy', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore({ vercel: 'vtok_1234567890' });
    await cmdInit({ cwd: root, secretStore: store }, { slug: 'env-app', domain: 'env.example.com' });
    const dir = path.join(root, 'env-app');
    fs.writeFileSync(path.join(dir, '.env.local'), 'DATABASE_URL=postgres://secret\nRESEND_API_KEY=re_secret\n', 'utf8');

    const syncedUrls: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/env?upsert=true')) {
        syncedUrls.push(url);
        return new Response(JSON.stringify({ created: true }), { status: 200 });
      }
      if (url.includes('/v9/projects/')) return new Response('', { status: 404 });
      if (url.includes('/v10/projects')) return new Response(JSON.stringify({ id: 'prj_env', name: 'env-app' }), { status: 200 });
      if (url.includes('/v13/deployments')) return new Response(JSON.stringify({ id: 'dpl_env', url: 'env-app.vercel.app', readyState: 'READY' }), { status: 200 });
      return new Response('', { status: 404 });
    };

    const res = await cmdDeploy({ cwd: dir, secretStore: store, fetchImpl: mockFetch }, { prod: false, skipGithub: true });
    expect(res.exitCode).toBe(EXIT_CODES.OK);
    expect(res.envelope.data?.env_keys_synced).toEqual(['DATABASE_URL', 'RESEND_API_KEY']);
    expect(JSON.stringify(res.envelope)).not.toContain('postgres://secret');
    expect(JSON.stringify(res.envelope)).not.toContain('re_secret');
    expect(syncedUrls.length).toBe(2);
  });

  it('safeGitCommitAndPush keeps token out of .git/config and sanitizes errors', () => {
    const dir = makeTmp();
    fs.writeFileSync(path.join(dir, 'index.ts'), 'export const ok = true;\n', 'utf8');
    const secretTok = 'ghp_superSecretToken123456';
    const b64 = Buffer.from(`x-access-token:${secretTok}`).toString('base64');

    const res = safeGitCommitAndPush({
      cwd: dir,
      repoFullName: 'okship-bot/test-safe-push',
      token: secretTok,
      execImpl: ((cmd: string, args: readonly string[], opts?: unknown) => {
        if (args[0] === '-c' && args[1]?.includes('extraHeader')) {
          const err = new Error(`fatal: auth failed for ${secretTok} / ${b64}`);
          throw err;
        }
        return execFileSync(cmd, args as string[], opts as Parameters<typeof execFileSync>[2]);
      }) as typeof execFileSync
    });

    expect(res.pushed).toBe(false);
    expect(res.error).not.toContain(secretTok);
    expect(res.error).not.toContain(b64);
    expect(res.error).toContain('[REDACTED]');
    const gitCfg = fs.readFileSync(path.join(dir, '.git/config'), 'utf8');
    expect(gitCfg).toContain('https://github.com/okship-bot/test-safe-push.git');
    expect(gitCfg).not.toContain(secretTok);
  });

  it('protects existing page.tsx on add ui, adopts existing apps via init ., detects app/ on audit --fix, and keeps pending gate open on wait timeout', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore();
    fs.mkdirSync(path.join(root, 'existing/app'), { recursive: true });
    fs.writeFileSync(path.join(root, 'existing/package.json'), JSON.stringify({ name: 'existing-site' }), 'utf8');
    fs.writeFileSync(path.join(root, 'existing/app/page.tsx'), 'export default function Home(){return <h1>Custom</h1>}\n', 'utf8');

    const adopt = await cmdInit({ cwd: path.join(root, 'existing'), secretStore: store }, { slug: '.' });
    expect(adopt.exitCode).toBe(EXIT_CODES.OK);
    expect(adopt.envelope.data?.mode).toBe('adopt');

    // add ui must NOT overwrite existing app/page.tsx
    const uiRes = await cmdAdd({ cwd: path.join(root, 'existing'), secretStore: store }, { module: 'ui' });
    expect(uiRes.exitCode).toBe(EXIT_CODES.OK);
    expect(fs.readFileSync(path.join(root, 'existing/app/page.tsx'), 'utf8')).toContain('Custom');
    expect(fs.existsSync(path.join(root, 'existing/app/page.okship.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'existing/app/pricing/page.tsx'))).toBe(true);

    // audit --fix writes legal pages into root app/, NOT src/app/
    await cmdAudit({ cwd: path.join(root, 'existing'), secretStore: store }, { fix: true });
    expect(fs.existsSync(path.join(root, 'existing/app/privacy/page.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'existing/src/app/privacy/page.tsx'))).toBe(false);

    // wait timeout leaves gate pending (not expired)
    const gid = 'gate_timeout_open';
    writeLocalGateRecord(path.join(root, 'existing'), {
      id: gid,
      type: 'auth',
      provider: 'vercel',
      title: 'Connect Vercel',
      reason: 'Auth',
      risk: 'medium',
      status: 'pending',
      url: 'http://127.0.0.1:44444/g/gate_timeout_open?k=x',
      port: 44444,
      expires_at: new Date(Date.now() + 600_000).toISOString()
    });
    const wRes = await cmdWait({ cwd: path.join(root, 'existing'), secretStore: store }, { gateId: gid, timeoutSeconds: 0.3 });
    expect(wRes.exitCode).toBe(EXIT_CODES.OK);
    expect(wRes.envelope.status).toBe('in_progress');
    expect(wRes.envelope.data?.still_open).toBe(true);
  });

  it('verifies v0.2.0 full SaaS backend loop (Better Auth tables, billing webhook DB sync, portal, checkout button, leads)', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore();
    await cmdInit({ cwd: root, secretStore: store }, { slug: 'bill-check', domain: 'bill.example.com' });
    const dir = path.join(root, 'bill-check');

    // Recommended order: db -> auth -> billing -> ui -> email
    await cmdAdd({ cwd: dir, secretStore: store }, { module: 'db' });
    await cmdAdd({ cwd: dir, secretStore: store }, { module: 'auth' });
    await cmdAdd({ cwd: dir, secretStore: store }, { module: 'billing', provider: 'stripe' });
    await cmdAdd({ cwd: dir, secretStore: store }, { module: 'ui' });
    await cmdAdd({ cwd: dir, secretStore: store }, { module: 'email' });

    const schemaSrc = fs.readFileSync(path.join(dir, 'src/db/schema.ts'), 'utf8');
    for (const tbl of ['export const user', 'export const session', 'export const account', 'export const verification', 'export const subscriptions', 'export const orders', 'export const webhookEvents', 'export const leads']) {
      expect(schemaSrc).toContain(tbl);
    }

    const authSrc = fs.readFileSync(path.join(dir, 'src/lib/auth.ts'), 'utf8');
    expect(authSrc).toContain('drizzleAdapter');
    expect(fs.readFileSync(path.join(dir, 'src/components/SocialSignInButtons.tsx'), 'utf8')).toContain("method: 'POST'");
    expect(fs.readFileSync(path.join(dir, 'src/components/AuthForm.tsx'), 'utf8')).toContain('/api/auth/sign-up/email');
    expect(fs.readFileSync(path.join(dir, 'src/components/SignOutButton.tsx'), 'utf8')).toContain('/api/auth/sign-out');

    const billingSrc = fs.readFileSync(path.join(dir, 'src/lib/billing.ts'), 'utf8');
    expect(billingSrc).toContain('timingSafeEqual');
    expect(billingSrc).toContain('Invalid Stripe signature');
    expect(billingSrc).toContain('createBillingPortalUrl');
    expect(billingSrc).toContain('normalizeWebhookEvent');
    expect(billingSrc).toContain('api.paddle.com');
    expect(billingSrc).toContain('api.creem.io');

    const entSrc = fs.readFileSync(path.join(dir, 'src/lib/entitlements.ts'), 'utf8');
    expect(entSrc).toContain('webhookEvents');
    expect(entSrc).toContain('onConflictDoUpdate');
    expect(entSrc).toContain('getUserEntitlement');

    const webhookSrc = fs.readFileSync(path.join(dir, 'src/app/api/webhooks/billing/route.ts'), 'utf8');
    expect(webhookSrc).toContain('syncBillingEventToDb');
    expect(fs.existsSync(path.join(dir, 'src/app/api/billing/portal/route.ts'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/app/api/billing/status/route.ts'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'src/components/CheckoutButton.tsx'), 'utf8')).toContain('/api/billing/checkout');
    expect(fs.readFileSync(path.join(dir, 'src/app/api/leads/route.ts'), 'utf8')).toContain('onConflictDoNothing');
    expect(fs.readFileSync(path.join(dir, 'src/lib/email.ts'), 'utf8')).toContain('sendWelcomeEmail');
  });

  it('supports v0.3.0 auto .env.local secret, db setup, billing setup/simulate, and alabaster UI theme', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore({
      stripe: 'sk_test_mock_secret_123',
      neon: 'neon_api_mock_secret_456'
    });
    await cmdInit({ cwd: root, secretStore: store }, { slug: 'v3-app', brand: 'V3 App', domain: 'v3.example.com' });
    const dir = path.join(root, 'v3-app');

    // 1. add auth auto-initializes BETTER_AUTH_SECRET in .env.local
    const authRes = await cmdAdd({ cwd: dir, secretStore: store }, { module: 'auth' });
    expect(authRes.exitCode).toBe(EXIT_CODES.OK);
    const envAfterAuth = fs.readFileSync(path.join(dir, '.env.local'), 'utf8');
    expect(envAfterAuth).toMatch(/BETTER_AUTH_SECRET=[a-f0-9]{64}/);
    expect(fs.readFileSync(path.join(dir, 'src/app/dashboard/page.tsx'), 'utf8')).toContain('Production Readiness Checklist');

    // 2. add ui --theme alabaster
    const uiRes = await cmdAdd({ cwd: dir, secretStore: store }, { module: 'ui', theme: 'alabaster', force: true });
    expect(uiRes.exitCode).toBe(EXIT_CODES.OK);
    const landing = fs.readFileSync(path.join(dir, 'src/components/LandingSections.tsx'), 'utf8');
    expect(landing).toContain("'use client'");
    expect(landing).toContain('Yearly · Save 20%');
    expect(fs.readFileSync(path.join(dir, 'src/app/page.tsx'), 'utf8')).toContain('bg-[#fafafa]');

    // 3. cmdDbSetup (mock Neon API -> writes DATABASE_URL, never leaks URI)
    const neonUrl = 'postgresql://neondb_owner:supersecret@ep-demo.us-east-1.aws.neon.tech/neondb';
    const mockNeonFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://console.neon.tech/api/v2/projects') {
        return new Response(
          JSON.stringify({
            project: { id: 'proj_mock_1', name: 'v3-app' },
            connection_uris: [{ connection_uri: neonUrl }]
          }),
          { status: 201 }
        );
      }
      return new Response('', { status: 404 });
    };
    const dbSetupRes = await cmdDbSetup({ cwd: dir, secretStore: store, fetchImpl: mockNeonFetch }, { name: 'v3-app' });
    expect(dbSetupRes.exitCode).toBe(EXIT_CODES.OK);
    expect(JSON.stringify(dbSetupRes.envelope)).not.toContain('supersecret');
    expect(fs.readFileSync(path.join(dir, '.env.local'), 'utf8')).toContain(`DATABASE_URL=${neonUrl}`);

    // 4. cmdBillingSetup (mock Stripe API -> creates product/price/webhook & writes .env.local without leaking secret)
    const mockStripeFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://api.stripe.com/v1/products') {
        return new Response(JSON.stringify({ id: 'prod_mock_1' }), { status: 200 });
      }
      if (url === 'https://api.stripe.com/v1/prices') {
        return new Response(JSON.stringify({ id: 'price_mock_1' }), { status: 200 });
      }
      if (url.startsWith('https://api.stripe.com/v1/webhook_endpoints') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }
      if (url === 'https://api.stripe.com/v1/webhook_endpoints' && init?.method === 'POST') {
        return new Response(JSON.stringify({ id: 'we_mock_1', url: 'https://v3.example.com/api/webhooks/billing', secret: 'whsec_mock_secret_789' }), { status: 200 });
      }
      return new Response('', { status: 404 });
    };
    const billRes = await cmdBillingSetup({ cwd: dir, secretStore: store, fetchImpl: mockStripeFetch }, { priceUsd: 29, interval: 'month' });
    expect(billRes.exitCode).toBe(EXIT_CODES.OK);
    expect(billRes.envelope.data?.price_id).toBe('price_mock_1');
    expect(JSON.stringify(billRes.envelope)).not.toContain('whsec_mock_secret_789');
    expect(JSON.stringify(billRes.envelope)).not.toContain('sk_test_mock_secret_123');
    const envAfterBill = fs.readFileSync(path.join(dir, '.env.local'), 'utf8');
    expect(envAfterBill).toContain('STRIPE_PRICE_ID=price_mock_1');
    expect(envAfterBill).toContain('STRIPE_WEBHOOK_SECRET=whsec_mock_secret_789');

    // 5. cmdBillingSimulate signs real HMAC-SHA256 Stripe webhook
    let capturedSig = '';
    const mockWhFetch: typeof fetch = async (_input, init) => {
      capturedSig = new Headers(init?.headers).get('stripe-signature') ?? '';
      return new Response(JSON.stringify({ received: true, kind: 'subscription_upsert' }), { status: 200 });
    };
    const simRes = await cmdBillingSimulate({ cwd: dir, secretStore: store, fetchImpl: mockWhFetch }, { event: 'checkout.session.completed' });
    expect(simRes.exitCode).toBe(EXIT_CODES.OK);
    expect(simRes.envelope.data?.ok).toBe(true);
    expect(capturedSig).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/);
  });

  it('supports v0.4.0 1-command --stack ai-saas with terminal theme, Magic Link, Markdown blog + RSS + OG, credits/ai/admin, and Lemon Squeezy simulator', async () => {
    const root = makeTmp();
    const store = createMemorySecretStore();
    const initRes = await cmdInit(
      { cwd: root, secretStore: store },
      {
        slug: 'ai-starter',
        brand: 'AI Starter',
        domain: 'ai.example.com',
        stack: 'ai-saas',
        theme: 'terminal',
        provider: 'lemonsqueezy'
      }
    );
    expect(initRes.exitCode).toBe(EXIT_CODES.OK);
    expect(initRes.envelope.data?.stack).toBe('ai-saas');
    expect(initRes.envelope.data?.modules_installed).toEqual([
      'db',
      'auth',
      'billing',
      'credits',
      'ai',
      'ui',
      'email',
      'blog',
      'admin'
    ]);

    const dir = path.join(root, 'ai-starter');
    expect(fs.existsSync(path.join(dir, 'src/config.ts'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/lib/seo.ts'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'src/db/schema.ts'), 'utf8')).toContain('creditBalances');
    expect(fs.readFileSync(path.join(dir, 'src/lib/auth.ts'), 'utf8')).toContain('magicLink');
    expect(fs.readFileSync(path.join(dir, 'src/components/AuthForm.tsx'), 'utf8')).toContain('/api/auth/sign-in/magic-link');
    expect(fs.existsSync(path.join(dir, 'src/components/AccountMenu.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/components/DashboardWorkspaceExtras.tsx'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'src/lib/billing.ts'), 'utf8')).toContain("ACTIVE_BILLING_PROVIDER: BillingProvider = 'lemonsqueezy'");
    expect(fs.readFileSync(path.join(dir, 'src/lib/credits.ts'), 'utf8')).toContain('deductCredits');
    expect(fs.readFileSync(path.join(dir, 'src/app/api/ai/generate/route.ts'), 'utf8')).toContain('x-credits-remaining');
    expect(fs.readFileSync(path.join(dir, 'src/app/admin/page.tsx'), 'utf8')).toContain('Founder Admin');
    expect(fs.existsSync(path.join(dir, 'content/posts/introducing-ai-starter.md'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/app/blog/rss.xml/route.ts'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/app/blog/[slug]/opengraph-image.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/components/ui/Modal.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/components/ui/Toast.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'src/components/ui/FeaturesTabs.tsx'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'src/app/page.tsx'), 'utf8')).toContain('bg-[#070b08]');

    // Test Lemon Squeezy HMAC webhook simulation
    fs.appendFileSync(path.join(dir, '.env.local'), 'LEMONSQUEEZY_WEBHOOK_SECRET=ls_test_wh_secret_123\n');
    let lsSig = '';
    let lsBody = '';
    const mockLsFetch: typeof fetch = async (_input, init) => {
      lsSig = new Headers(init?.headers).get('x-signature') ?? '';
      lsBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ received: true, provider: 'lemonsqueezy', kind: 'subscription_upsert' }), { status: 200 });
    };
    const lsSim = await cmdBillingSimulate(
      { cwd: dir, secretStore: store, fetchImpl: mockLsFetch },
      { provider: 'lemonsqueezy', event: 'subscription_created', email: 'buyer@ai.example.com' }
    );
    expect(lsSim.exitCode).toBe(EXIT_CODES.OK);
    expect(lsSim.envelope.data?.ok).toBe(true);
    expect(lsSig).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.parse(lsBody).meta.event_name).toBe('subscription_created');
  });
});

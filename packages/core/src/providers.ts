import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface ProviderHttpError {
  status: number;
  message: string;
}

export class ProviderError extends Error {
  status: number;
  retryable: boolean;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.retryable = status === 429 || status >= 500;
  }
}

async function fetchJson<T>(
  url: string,
  init: RequestInit,
  fetchImpl: typeof fetch
): Promise<T> {
  const res = await fetchImpl(url, init);
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { message: text.slice(0, 300) };
  }
  if (!res.ok) {
    const errObj = parsed as { error?: { message?: string }; message?: string } | null;
    const msg =
      errObj?.error?.message ?? errObj?.message ?? `HTTP ${res.status} from ${url}`;
    throw new ProviderError(res.status, msg);
  }
  return parsed as T;
}

export function createGitHubAdapter(token: string, fetchImpl: typeof fetch = fetch) {
  const base = 'https://api.github.com';
  const headers = {
    authorization: `Bearer ${token}`,
    accept: 'application/vnd.github+json',
    'user-agent': 'okship-cli/0.1'
  };

  return {
    async whoami(): Promise<{ login: string; id: number }> {
      return fetchJson(`${base}/user`, { headers }, fetchImpl);
    },
    async ensureRepo(name: string, isPrivate = true): Promise<{ full_name: string; html_url: string; clone_url: string; created: boolean }> {
      const me = await this.whoami();
      const fullName = `${me.login}/${name}`;
      const existing = await fetchImpl(`${base}/repos/${fullName}`, { headers });
      if (existing.ok) {
        const data = (await existing.json()) as { full_name: string; html_url: string; clone_url: string };
        return { ...data, created: false };
      }
      const created = await fetchJson<{ full_name: string; html_url: string; clone_url: string }>(
        `${base}/user/repos`,
        {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({
            name,
            private: isPrivate,
            auto_init: false,
            description: `Scaffolded with okship`
          })
        },
        fetchImpl
      );
      return { ...created, created: true };
    }
  };
}

function collectUploadFiles(rootDir: string): { file: string; data: string }[] {
  const skipDirs = new Set(['node_modules', '.next', '.git', '.okship', 'dist', '.turbo']);
  const files: { file: string; data: string }[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skipDirs.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const rel = path.relative(rootDir, full).replaceAll('\\', '/');
        const buf = fs.readFileSync(full);
        if (buf.length > 5_000_000) continue;
        files.push({ file: rel, data: buf.toString('utf8') });
      }
    }
  };
  walk(rootDir);
  return files;
}

export function createVercelAdapter(token: string, fetchImpl: typeof fetch = fetch) {
  const base = 'https://api.vercel.com';
  const headers = {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json'
  };

  return {
    async whoami(): Promise<{ user: { username: string; id: string } }> {
      return fetchJson(`${base}/v2/user`, { headers }, fetchImpl);
    },
    async ensureProject(name: string): Promise<{ id: string; name: string; created: boolean }> {
      const check = await fetchImpl(`${base}/v9/projects/${encodeURIComponent(name)}`, { headers });
      if (check.ok) {
        const data = (await check.json()) as { id: string; name: string };
        return { ...data, created: false };
      }
      const created = await fetchJson<{ id: string; name: string }>(
        `${base}/v10/projects`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ name, framework: 'nextjs' })
        },
        fetchImpl
      );
      return { ...created, created: true };
    },
    async createDeployment(opts: {
      projectName: string;
      cwd: string;
      target: 'production' | 'preview';
    }): Promise<{ id: string; url: string; readyState: string }> {
      const files = collectUploadFiles(opts.cwd);
      const data = await fetchJson<{ id: string; url: string; readyState?: string }>(
        `${base}/v13/deployments`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: opts.projectName,
            target: opts.target === 'production' ? 'production' : undefined,
            files: files.map((f) => ({ file: f.file, data: f.data, encoding: 'utf-8' })),
            projectSettings: { framework: 'nextjs' }
          })
        },
        fetchImpl
      );
      const url = data.url.startsWith('http') ? data.url : `https://${data.url}`;
      return { id: data.id, url, readyState: data.readyState ?? 'QUEUED' };
    },
    async attachDomain(projectIdOrName: string, domain: string): Promise<{ name: string; verified: boolean; verification?: unknown[] }> {
      return fetchJson(
        `${base}/v10/projects/${encodeURIComponent(projectIdOrName)}/domains`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: domain })
        },
        fetchImpl
      );
    },
    async getDomainConfig(domain: string): Promise<{ misconfigured: boolean; configuredBy?: string | null }> {
      return fetchJson(
        `${base}/v6/domains/${encodeURIComponent(domain)}/config`,
        { headers },
        fetchImpl
      );
    },
    async syncEnvVars(
      projectIdOrName: string,
      vars: Record<string, string>,
      targets: ('production' | 'preview')[] = ['production', 'preview']
    ): Promise<{ synced: string[] }> {
      const synced: string[] = [];
      for (const [key, value] of Object.entries(vars)) {
        if (!key || value === '') continue;
        await fetchJson(
          `${base}/v10/projects/${encodeURIComponent(projectIdOrName)}/env?upsert=true`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({ key, value, type: 'encrypted', target: targets })
          },
          fetchImpl
        );
        synced.push(key);
      }
      return { synced };
    }
  };
}

export function createCloudflareAdapter(token: string, fetchImpl: typeof fetch = fetch) {
  const base = 'https://api.cloudflare.com/client/v4';
  const headers = {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json'
  };

  return {
    async verify(): Promise<{ success: boolean }> {
      return fetchJson(`${base}/user/tokens/verify`, { headers }, fetchImpl);
    },
    async findZone(domain: string): Promise<{ id: string; name: string } | null> {
      const parts = domain.split('.');
      for (let i = 0; i < parts.length - 1; i++) {
        const candidate = parts.slice(i).join('.');
        const res = await fetchJson<{ result: { id: string; name: string }[] }>(
          `${base}/zones?name=${encodeURIComponent(candidate)}`,
          { headers },
          fetchImpl
        );
        if (res.result[0]) return res.result[0];
      }
      return null;
    },
    async upsertDnsRecord(
      zoneId: string,
      record: { type: 'A' | 'CNAME' | 'TXT'; name: string; content: string; proxied?: boolean }
    ): Promise<{ id: string; name: string }> {
      const existing = await fetchJson<{ result: { id: string }[] }>(
        `${base}/zones/${zoneId}/dns_records?type=${record.type}&name=${encodeURIComponent(record.name)}`,
        { headers },
        fetchImpl
      );
      if (existing.result[0]) {
        const updated = await fetchJson<{ result: { id: string; name: string } }>(
          `${base}/zones/${zoneId}/dns_records/${existing.result[0].id}`,
          {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              type: record.type,
              name: record.name,
              content: record.content,
              proxied: Boolean(record.proxied)
            })
          },
          fetchImpl
        );
        return updated.result;
      }
      const created = await fetchJson<{ result: { id: string; name: string } }>(
        `${base}/zones/${zoneId}/dns_records`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            type: record.type,
            name: record.name,
            content: record.content,
            proxied: Boolean(record.proxied)
          })
        },
        fetchImpl
      );
      return created.result;
    }
  };
}

export function sanitizeSecret(text: string, secret: string): string {
  if (!secret) return text;
  return text.split(secret).join('[REDACTED]');
}

export function safeGitCommitAndPush(opts: {
  cwd: string;
  repoFullName: string;
  token: string;
  branch?: string;
  commitMessage?: string;
  execImpl?: typeof execFileSync;
}): { pushed: boolean; committed: boolean; remoteUrl: string; error?: string } {
  const exec = opts.execImpl ?? execFileSync;
  const branch = opts.branch ?? 'main';
  const remoteUrl = `https://github.com/${opts.repoFullName}.git`;
  const basicAuth = Buffer.from(`x-access-token:${opts.token}`).toString('base64');

  const runGit = (args: string[], extraEnv?: Record<string, string>) =>
    exec('git', args, {
      cwd: opts.cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, ...extraEnv }
    });

  try {
    // 1. Initialize local git repo if missing
    if (!fs.existsSync(path.join(opts.cwd, '.git'))) {
      runGit(['init', '-b', branch]);
    }

    // 2. Ensure sensitive files stay ignored before staging
    const giPath = path.join(opts.cwd, '.gitignore');
    const existingGi = fs.existsSync(giPath) ? fs.readFileSync(giPath, 'utf8') : '';
    const giLines = new Set(existingGi.split(/\r?\n/).map((l) => l.trim()));
    const requiredIgnores = ['.okship/', '.env', '.env.local', 'node_modules/', '.next/'];
    const missing = requiredIgnores.filter((r) => !giLines.has(r));
    if (missing.length > 0) {
      const prefix = existingGi.length && !existingGi.endsWith('\n') ? '\n' : '';
      fs.writeFileSync(giPath, `${existingGi}${prefix}${missing.join('\n')}\n`, 'utf8');
    }

    // 3. Stage and commit if dirty
    runGit(['add', '-A']);
    let committed = false;
    const status = String(runGit(['status', '--porcelain'])).trim();
    if (status.length > 0) {
      runGit([
        '-c', 'user.name=okship-bot',
        '-c', 'user.email=bot@okship.vyrakit.com',
        'commit', '-m', opts.commitMessage ?? 'chore: deploy via okship'
      ]);
      committed = true;
    }

    // 4. Keep token-free remote URL in .git/config
    try {
      runGit(['remote', 'get-url', 'origin']);
      runGit(['remote', 'set-url', 'origin', remoteUrl]);
    } catch {
      runGit(['remote', 'add', 'origin', remoteUrl]);
    }

    // 5. Push using ephemeral HTTP extraHeader (never saved to .git/config)
    runGit(
      ['-c', `http.https://github.com/.extraHeader=Authorization: Basic ${basicAuth}`, 'push', '-u', 'origin', `HEAD:${branch}`],
      { GIT_TERMINAL_PROMPT: '0' }
    );

    return { pushed: true, committed, remoteUrl };
  } catch (err) {
    const raw =
      (err as { stderr?: string; message?: string }).stderr ||
      (err as Error).message ||
      'git push failed';
    return {
      pushed: false,
      committed: false,
      remoteUrl,
      error: sanitizeSecret(
        sanitizeSecret(String(raw).trim().slice(0, 300), basicAuth),
        opts.token
      )
    };
  }
}

export async function submitIndexNow(opts: {
  host: string;
  key: string;
  urls: string[];
  fetchImpl?: typeof fetch;
}): Promise<{ status: number; accepted: boolean }> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const res = await fetchImpl('https://api.indexnow.org/IndexNow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: opts.host,
      key: opts.key,
      keyLocation: `https://${opts.host}/${opts.key}.txt`,
      urlList: opts.urls
    })
  });
  return {
    status: res.status,
    accepted: res.status === 200 || res.status === 202
  };
}

export function createStripeAdapter(secretKey: string, fetchImpl: typeof fetch = fetch) {
  const base = 'https://api.stripe.com/v1';
  const formHeaders = {
    authorization: `Bearer ${secretKey}`,
    'content-type': 'application/x-www-form-urlencoded'
  };

  return {
    async createProductAndPrice(opts: {
      name: string;
      amountUsd: number;
      interval: 'month' | 'year' | 'one_time';
    }): Promise<{ product_id: string; price_id: string }> {
      const prodBody = new URLSearchParams({ name: opts.name });
      const prod = await fetchJson<{ id: string }>(
        `${base}/products`,
        { method: 'POST', headers: formHeaders, body: prodBody },
        fetchImpl
      );
      const priceBody = new URLSearchParams({
        product: prod.id,
        unit_amount: String(Math.round(opts.amountUsd * 100)),
        currency: 'usd'
      });
      if (opts.interval !== 'one_time') {
        priceBody.set('recurring[interval]', opts.interval);
      }
      const price = await fetchJson<{ id: string }>(
        `${base}/prices`,
        { method: 'POST', headers: formHeaders, body: priceBody },
        fetchImpl
      );
      return { product_id: prod.id, price_id: price.id };
    },
    async ensureWebhookEndpoint(opts: {
      url: string;
      events: string[];
    }): Promise<{ id: string; url: string; secret?: string; created: boolean }> {
      const list = await fetchJson<{ data?: Array<{ id: string; url: string }> }>(
        `${base}/webhook_endpoints?limit=50`,
        { method: 'GET', headers: { authorization: `Bearer ${secretKey}` } },
        fetchImpl
      );
      const existing = list.data?.find((e) => e.url === opts.url);
      if (existing) {
        return { id: existing.id, url: existing.url, created: false };
      }
      const body = new URLSearchParams({ url: opts.url });
      for (const evt of opts.events) {
        body.append('enabled_events[]', evt);
      }
      const created = await fetchJson<{ id: string; url: string; secret?: string }>(
        `${base}/webhook_endpoints`,
        { method: 'POST', headers: formHeaders, body },
        fetchImpl
      );
      return { id: created.id, url: created.url, secret: created.secret, created: true };
    }
  };
}

export function createNeonAdapter(apiKey: string, fetchImpl: typeof fetch = fetch) {
  const base = 'https://console.neon.tech/api/v2';
  const headers = {
    authorization: `Bearer ${apiKey}`,
    'content-type': 'application/json',
    accept: 'application/json'
  };

  return {
    async createProject(opts: {
      name: string;
      regionId?: string;
    }): Promise<{ project_id: string; name: string; database_url: string }> {
      const body: Record<string, unknown> = {
        project: {
          name: opts.name,
          ...(opts.regionId ? { region_id: opts.regionId } : {})
        }
      };
      const res = await fetchJson<{
        project?: { id?: string; name?: string };
        connection_uris?: Array<{ connection_uri?: string }>;
      }>(
        `${base}/projects`,
        { method: 'POST', headers, body: JSON.stringify(body) },
        fetchImpl
      );
      const projectId = res.project?.id ?? '';
      const name = res.project?.name ?? opts.name;
      const databaseUrl = res.connection_uris?.[0]?.connection_uri ?? '';
      if (!projectId || !databaseUrl) {
        throw new ProviderError(502, 'Neon response missing project id or connection URI.');
      }
      return { project_id: projectId, name, database_url: databaseUrl };
    }
  };
}

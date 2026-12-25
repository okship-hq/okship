import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Gate, GateRisk, GateStatus, GateType } from '@okship/protocol';
import { makeGateId } from '@okship/protocol';
import { createSecretStore, type SecretKey, type SecretStore } from './secrets.js';
import { getLocalGatesDir } from './state.js';

export interface LocalGateSpec {
  id: string;
  type: GateType;
  provider: string;
  title: string;
  reason: string;
  risk: GateRisk;
  capability: string;
  csrf: string;
  expires_at: string;
  token_url?: string;
  token_help?: string;
  secret_key?: SecretKey;
  input_label?: string;
  action?: string;
  metadata?: Record<string, unknown>;
}

export interface LocalGateRecord {
  id: string;
  type: GateType;
  provider: string;
  title: string;
  reason: string;
  risk: GateRisk;
  status: GateStatus;
  url: string;
  port: number;
  pid?: number;
  expires_at: string;
  resolved_at?: string;
  input_value?: string;
  action?: string;
  metadata?: Record<string, unknown>;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function tokenHelpFor(provider: string): { url: string; help: string } {
  switch (provider) {
    case 'vercel':
      return {
        url: 'https://vercel.com/account/tokens',
        help: 'Create a scoped Vercel Access Token and paste it below. It goes straight into your OS keychain — never into AI chat.'
      };
    case 'github':
      return {
        url: 'https://github.com/settings/personal-access-tokens/new',
        help: 'Create a fine-grained GitHub token with Repository Contents & Administration (read/write). It goes straight into your OS keychain.'
      };
    case 'cloudflare':
      return {
        url: 'https://dash.cloudflare.com/profile/api-tokens',
        help: 'Create a Cloudflare API Token with Zone:DNS:Edit permission. It goes straight into your OS keychain.'
      };
    default:
      return {
        url: 'https://okship.vyrakit.com/docs/connect',
        help: 'Paste the scoped API token below. It goes straight into your OS keychain.'
      };
  }
}

function renderGatePage(spec: LocalGateSpec, errorMsg?: string): string {
  const badgeColor =
    spec.risk === 'high' ? '#ef4444' : spec.risk === 'medium' ? '#f59e0b' : '#10b981';
  const errHtml = errorMsg
    ? `<div style="margin:12px 0;padding:10px 12px;border:1px solid #ef4444;border-radius:8px;color:#fecaca;background:#2a1215;font-size:13px">${escapeHtml(errorMsg)}</div>`
    : '';

  let bodyForm = '';
  if (spec.type === 'auth') {
    const info = {
      url: spec.token_url ?? tokenHelpFor(spec.provider).url,
      help: spec.token_help ?? tokenHelpFor(spec.provider).help
    };
    bodyForm = `
      <p style="color:#a1a1aa;font-size:14px;line-height:1.6;margin:12px 0">${escapeHtml(info.help)}</p>
      <a href="${escapeHtml(info.url)}" target="_blank" rel="noopener noreferrer"
         style="display:inline-block;margin:4px 0 18px;color:#f59e0b;font-size:13px;text-decoration:underline">
        Open ${escapeHtml(spec.provider)} token settings ↗
      </a>
      <form method="POST" action="/g/${escapeHtml(spec.id)}/submit?k=${escapeHtml(spec.capability)}">
        <input type="hidden" name="csrf" value="${escapeHtml(spec.csrf)}" />
        <label style="display:block;font-size:12px;color:#a1a1aa;margin-bottom:6px;text-transform:uppercase;letter-spacing:.08em">
          ${escapeHtml(spec.provider)} API Token (stored locally in keychain)
        </label>
        <input name="token" type="password" required autocomplete="off" autofocus
               placeholder="Paste token here"
               style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:8px;border:1px solid #27272a;background:#09090b;color:#f4f4f5;font-family:ui-monospace,monospace;font-size:14px;margin-bottom:16px" />
        <div style="display:flex;gap:10px">
          <button name="decision" value="approved" type="submit"
                  style="flex:1;padding:11px 16px;border:0;border-radius:8px;background:#10b981;color:#052e16;font-weight:600;cursor:pointer;font-size:14px">
            Save to Keychain &amp; Continue
          </button>
          <button name="decision" value="denied" type="submit" formnovalidate
                  style="padding:11px 16px;border:1px solid #3f3f46;border-radius:8px;background:transparent;color:#d4d4d8;cursor:pointer;font-size:14px">
            Deny
          </button>
        </div>
      </form>`;
  } else if (spec.type === 'input') {
    bodyForm = `
      <form method="POST" action="/g/${escapeHtml(spec.id)}/submit?k=${escapeHtml(spec.capability)}">
        <input type="hidden" name="csrf" value="${escapeHtml(spec.csrf)}" />
        <label style="display:block;font-size:12px;color:#a1a1aa;margin-bottom:6px;text-transform:uppercase;letter-spacing:.08em">
          ${escapeHtml(spec.input_label ?? 'Value')}
        </label>
        <input name="value" type="text" required autofocus
               style="width:100%;box-sizing:border-box;padding:11px 12px;border-radius:8px;border:1px solid #27272a;background:#09090b;color:#f4f4f5;font-family:ui-monospace,monospace;font-size:14px;margin-bottom:16px" />
        <div style="display:flex;gap:10px">
          <button name="decision" value="approved" type="submit"
                  style="flex:1;padding:11px 16px;border:0;border-radius:8px;background:#10b981;color:#052e16;font-weight:600;cursor:pointer;font-size:14px">
            Submit &amp; Continue
          </button>
          <button name="decision" value="denied" type="submit" formnovalidate
                  style="padding:11px 16px;border:1px solid #3f3f46;border-radius:8px;background:transparent;color:#d4d4d8;cursor:pointer;font-size:14px">
            Cancel
          </button>
        </div>
      </form>`;
  } else {
    bodyForm = `
      <form method="POST" action="/g/${escapeHtml(spec.id)}/submit?k=${escapeHtml(spec.capability)}" style="margin-top:20px">
        <input type="hidden" name="csrf" value="${escapeHtml(spec.csrf)}" />
        <div style="display:flex;gap:10px">
          <button name="decision" value="approved" type="submit"
                  style="flex:1;padding:11px 16px;border:0;border-radius:8px;background:#10b981;color:#052e16;font-weight:600;cursor:pointer;font-size:14px">
            Approve &amp; Continue
          </button>
          <button name="decision" value="denied" type="submit"
                  style="padding:11px 16px;border:1px solid #3f3f46;border-radius:8px;background:transparent;color:#d4d4d8;cursor:pointer;font-size:14px">
            Deny
          </button>
        </div>
      </form>`;
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>okship gate · ${escapeHtml(spec.title)}</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0d10;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:20px">
  <main style="width:100%;max-width:480px;background:#111419;border:1px solid #23272f;border-radius:14px;padding:28px;box-shadow:0 24px 60px rgba(0,0,0,.45)">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
      <span style="font-family:ui-monospace,monospace;font-size:13px;color:#f59e0b;letter-spacing:.06em">● NEEDS_HUMAN</span>
      <span style="font-family:ui-monospace,monospace;font-size:11px;padding:3px 8px;border-radius:99px;border:1px solid ${badgeColor};color:${badgeColor};text-transform:uppercase">${escapeHtml(spec.risk)} risk</span>
    </div>
    <h1 style="margin:0 0 8px;font-size:20px;font-weight:600">${escapeHtml(spec.title)}</h1>
    <p style="margin:0 0 12px;color:#a1a1aa;font-size:14px;line-height:1.5">${escapeHtml(spec.reason)}</p>
    <div style="font-family:ui-monospace,monospace;font-size:12px;color:#71717a;background:#0b0d10;border:1px solid #1f232b;border-radius:8px;padding:8px 10px;margin-bottom:12px">
      gate: ${escapeHtml(spec.id)} · provider: ${escapeHtml(spec.provider)} · local-only
    </div>
    ${errHtml}
    ${bodyForm}
    <p style="margin:18px 0 0;font-size:11px;color:#52525b;text-align:center">
      This page runs strictly on 127.0.0.1 and expires at ${escapeHtml(spec.expires_at)}.
    </p>
  </main>
</body>
</html>`;
}

function renderResolvedPage(status: 'approved' | 'denied', title: string): string {
  const color = status === 'approved' ? '#10b981' : '#ef4444';
  const label = status === 'approved' ? 'APPROVED · AGENT RESUMING' : 'DENIED · AGENT STOPPED';
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>okship · ${escapeHtml(label)}</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0d10;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:20px">
  <main style="width:100%;max-width:440px;background:#111419;border:1px solid #23272f;border-radius:14px;padding:32px;text-align:center">
    <div style="font-family:ui-monospace,monospace;font-size:13px;color:${color};letter-spacing:.08em;margin-bottom:12px">● ${escapeHtml(label)}</div>
    <h1 style="margin:0 0 10px;font-size:20px">${escapeHtml(title)}</h1>
    <p style="color:#a1a1aa;font-size:14px;line-height:1.5;margin:0">You can close this tab and return to your AI agent.</p>
  </main>
</body>
</html>`;
}

function parseFormBody(raw: string): Record<string, string> {
  const params = new URLSearchParams(raw);
  const out: Record<string, string> = {};
  for (const [k, v] of params.entries()) out[k] = v;
  return out;
}

export function writeLocalGateRecord(cwd: string, record: LocalGateRecord): string {
  const dir = getLocalGatesDir(cwd);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const filePath = path.join(dir, `${record.id}.json`);
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(record, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, filePath);
  return filePath;
}

export function readLocalGateRecord(cwd: string, gateId: string): LocalGateRecord | null {
  const filePath = path.join(getLocalGatesDir(cwd), `${gateId}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as LocalGateRecord;
  } catch {
    return null;
  }
}

export function startInProcessGateServer(opts: {
  cwd: string;
  spec: LocalGateSpec;
  secretStore?: SecretStore;
  autoClose?: boolean;
}): Promise<{ server: http.Server; port: number; url: string; resolved: Promise<LocalGateRecord> }> {
  const store = opts.secretStore ?? createSecretStore();
  let resolveDone!: (rec: LocalGateRecord) => void;
  const resolved = new Promise<LocalGateRecord>((r) => {
    resolveDone = r;
  });

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
    const providedCap = reqUrl.searchParams.get('k') ?? '';
    const isExpired = Date.now() > Date.parse(opts.spec.expires_at);

    const capBuf = Buffer.from(providedCap);
    const expectedBuf = Buffer.from(opts.spec.capability);
    const capOk =
      capBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(capBuf, expectedBuf);

    if (isExpired) {
      res.writeHead(410, { 'content-type': 'text/plain' });
      res.end('Gate expired.');
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === `/g/${opts.spec.id}`) {
      if (!capOk) {
        res.writeHead(403, { 'content-type': 'text/plain' });
        res.end('Invalid gate capability token.');
        return;
      }
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-frame-options': 'DENY'
      });
      res.end(renderGatePage(opts.spec));
      return;
    }

    if (req.method === 'POST' && reqUrl.pathname === `/g/${opts.spec.id}/submit`) {
      if (!capOk) {
        res.writeHead(403, { 'content-type': 'text/plain' });
        res.end('Invalid gate capability token.');
        return;
      }
      let raw = '';
      req.on('data', (chunk) => {
        raw += chunk;
        if (raw.length > 64_000) req.destroy();
      });
      req.on('end', () => {
        const form = parseFormBody(raw);
        if (form.csrf !== opts.spec.csrf) {
          res.writeHead(403, { 'content-type': 'text/plain' });
          res.end('Invalid CSRF token.');
          return;
        }
        const decision = form.decision === 'approved' ? 'approved' : 'denied';
        let inputValue: string | undefined;

        if (decision === 'approved' && opts.spec.type === 'auth') {
          const token = (form.token ?? '').trim();
          if (token.length < 8) {
            res.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
            res.end(renderGatePage(opts.spec, 'Token looks too short. Please paste a valid API token.'));
            return;
          }
          const secretKey = opts.spec.secret_key ?? (opts.spec.provider as SecretKey);
          store.set(secretKey, token);
        }

        if (decision === 'approved' && opts.spec.type === 'input') {
          inputValue = (form.value ?? '').trim();
          if (!inputValue) {
            res.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
            res.end(renderGatePage(opts.spec, 'Please enter a value before submitting.'));
            return;
          }
        }

        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        const record: LocalGateRecord = {
          id: opts.spec.id,
          type: opts.spec.type,
          provider: opts.spec.provider,
          title: opts.spec.title,
          reason: opts.spec.reason,
          risk: opts.spec.risk,
          status: decision,
          url: `http://127.0.0.1:${port}/g/${opts.spec.id}?k=${opts.spec.capability}`,
          port,
          expires_at: opts.spec.expires_at,
          resolved_at: new Date().toISOString(),
          input_value: inputValue,
          action: opts.spec.action,
          metadata: opts.spec.metadata
        };
        writeLocalGateRecord(opts.cwd, record);
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store'
        });
        res.end(renderResolvedPage(decision, opts.spec.title));
        resolveDone(record);
        if (opts.autoClose !== false) {
          setTimeout(() => server.close(), 150);
        }
      });
      return;
    }

    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind local gate server'));
        return;
      }
      const url = `http://127.0.0.1:${addr.port}/g/${opts.spec.id}?k=${opts.spec.capability}`;
      resolve({ server, port: addr.port, url, resolved });
    });
  });
}

export async function spawnDetachedLocalGate(opts: {
  cwd: string;
  type: GateType;
  provider: string;
  title: string;
  reason: string;
  risk: GateRisk;
  ttlSeconds?: number;
  secretKey?: SecretKey;
  inputLabel?: string;
  action?: string;
  metadata?: Record<string, unknown>;
  openBrowser?: boolean;
}): Promise<Gate> {
  const id = makeGateId();
  const capability = crypto.randomBytes(16).toString('hex');
  const csrf = crypto.randomBytes(16).toString('hex');
  const expiresAt = new Date(Date.now() + (opts.ttlSeconds ?? 600) * 1000).toISOString();

  const spec: LocalGateSpec = {
    id,
    type: opts.type,
    provider: opts.provider,
    title: opts.title,
    reason: opts.reason,
    risk: opts.risk,
    capability,
    csrf,
    expires_at: expiresAt,
    secret_key: opts.secretKey,
    input_label: opts.inputLabel,
    action: opts.action,
    metadata: opts.metadata
  };

  const gatesDir = getLocalGatesDir(opts.cwd);
  fs.mkdirSync(gatesDir, { recursive: true, mode: 0o700 });
  const specPath = path.join(gatesDir, `${id}.spec.json`);
  fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), { mode: 0o600 });

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const daemonScript = path.join(__dirname, 'gate-daemon.js');

  if (!fs.existsSync(daemonScript)) {
    throw new Error(`Gate daemon script missing at ${daemonScript}. Run npm run build first.`);
  }

  const child = spawn(process.execPath, [daemonScript, opts.cwd, specPath], {
    detached: true,
    stdio: 'ignore'
  });
  child.unref();

  // Wait up to 3s for daemon to write the listening record
  const recordPath = path.join(gatesDir, `${id}.json`);
  let rec: LocalGateRecord | null = null;
  for (let i = 0; i < 60; i++) {
    if (fs.existsSync(recordPath)) {
      rec = readLocalGateRecord(opts.cwd, id);
      if (rec?.url) break;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  if (!rec) {
    throw new Error('Local gate daemon failed to start in time.');
  }

  if (opts.openBrowser) {
    const opener =
      process.platform === 'darwin'
        ? 'open'
        : process.platform === 'win32'
          ? 'start'
          : 'xdg-open';
    try {
      const b = spawn(opener, [rec.url], { detached: true, stdio: 'ignore' });
      b.on('error', () => {});
      b.unref();
    } catch {
      // ignore if headless
    }
  }

  return {
    id,
    type: opts.type,
    provider: opts.provider,
    title: opts.title,
    reason: opts.reason,
    risk: opts.risk,
    status: 'pending',
    url: rec.url,
    expires_at: expiresAt,
    wait_cmd: `okship wait ${id} --json`,
    resume_cmd: 'okship resume --json',
    agent_instruction:
      opts.type === 'auth'
        ? 'STOP and show gate.url to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd — do NOT block on wait in the same turn. Never ask the user to paste tokens or secrets into chat.'
        : 'STOP and show gate.url and reason to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running gate.wait_cmd — do NOT block on wait in the same turn.',
    metadata: opts.metadata
  };
}

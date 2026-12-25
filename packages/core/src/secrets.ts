import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type SecretKey =
  | 'github'
  | 'vercel'
  | 'cloudflare'
  | 'stripe'
  | 'neon'
  | 'okship_cloud'
  | 'okship_cloud_url';

const ENV_MAP: Record<SecretKey, string> = {
  github: 'OKSHIP_TOKEN_GITHUB',
  vercel: 'OKSHIP_TOKEN_VERCEL',
  cloudflare: 'OKSHIP_TOKEN_CLOUDFLARE',
  stripe: 'OKSHIP_TOKEN_STRIPE',
  neon: 'OKSHIP_TOKEN_NEON',
  okship_cloud: 'OKSHIP_CLOUD_TOKEN',
  okship_cloud_url: 'OKSHIP_CLOUD_URL'
};

const SERVICE_NAME = 'io.github.okship-hq.cli';

export interface SecretStore {
  get(key: SecretKey): string | undefined;
  set(key: SecretKey, value: string): void;
  delete(key: SecretKey): void;
  has(key: SecretKey): boolean;
  backend(): string;
}

function readJsonFile(filePath: string): Record<string, string> {
  try {
    if (!fs.existsSync(filePath)) return {};
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeJsonFileSecure(filePath: string, data: Record<string, string>): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, filePath);
  try {
    fs.chmodSync(filePath, 0o600);
  } catch {
    // ignore on platforms without chmod
  }
}

function hasCommand(cmd: string): boolean {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export function createMemorySecretStore(initial?: Partial<Record<SecretKey, string>>): SecretStore {
  const map = new Map<SecretKey, string>();
  if (initial) {
    for (const [k, v] of Object.entries(initial)) {
      if (v) map.set(k as SecretKey, v);
    }
  }
  return {
    get: (k) => process.env[ENV_MAP[k]] || map.get(k),
    set: (k, v) => {
      map.set(k, v);
    },
    delete: (k) => {
      map.delete(k);
    },
    has: (k) => Boolean(process.env[ENV_MAP[k]] || map.get(k)),
    backend: () => 'memory'
  };
}

export function createSecretStore(opts?: { filePath?: string }): SecretStore {
  const overrideFile = opts?.filePath ?? process.env.OKSHIP_SECRET_FILE;
  if (overrideFile) {
    return {
      get: (k) => process.env[ENV_MAP[k]] || readJsonFile(overrideFile)[k],
      set: (k, v) => {
        const cur = readJsonFile(overrideFile);
        cur[k] = v;
        writeJsonFileSecure(overrideFile, cur);
      },
      delete: (k) => {
        const cur = readJsonFile(overrideFile);
        delete cur[k];
        writeJsonFileSecure(overrideFile, cur);
      },
      has: (k) => Boolean(process.env[ENV_MAP[k]] || readJsonFile(overrideFile)[k]),
      backend: () => 'file-0600'
    };
  }

  const platform = os.platform();
  if (platform === 'darwin' && hasCommand('security')) {
    return {
      get: (k) => {
        const fromEnv = process.env[ENV_MAP[k]];
        if (fromEnv) return fromEnv;
        try {
          const out = execFileSync(
            'security',
            ['find-generic-password', '-s', SERVICE_NAME, '-a', k, '-w'],
            { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
          ).trim();
          return out || undefined;
        } catch {
          return undefined;
        }
      },
      set: (k, v) => {
        execFileSync(
          'security',
          ['add-generic-password', '-U', '-s', SERVICE_NAME, '-a', k, '-w', v],
          { stdio: 'ignore' }
        );
      },
      delete: (k) => {
        try {
          execFileSync(
            'security',
            ['delete-generic-password', '-s', SERVICE_NAME, '-a', k],
            { stdio: 'ignore' }
          );
        } catch {
          // ignore if absent
        }
      },
      has: (k) => {
        if (process.env[ENV_MAP[k]]) return true;
        try {
          execFileSync(
            'security',
            ['find-generic-password', '-s', SERVICE_NAME, '-a', k],
            { stdio: 'ignore' }
          );
          return true;
        } catch {
          return false;
        }
      },
      backend: () => 'macos-keychain'
    };
  }

  if (platform === 'linux' && hasCommand('secret-tool')) {
    return {
      get: (k) => {
        const fromEnv = process.env[ENV_MAP[k]];
        if (fromEnv) return fromEnv;
        try {
          const out = execFileSync(
            'secret-tool',
            ['lookup', 'service', SERVICE_NAME, 'account', k],
            { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
          ).trim();
          return out || undefined;
        } catch {
          return undefined;
        }
      },
      set: (k, v) => {
        execFileSync(
          'secret-tool',
          ['store', `--label=okship:${k}`, 'service', SERVICE_NAME, 'account', k],
          { input: v, stdio: ['pipe', 'ignore', 'ignore'] }
        );
      },
      delete: (k) => {
        try {
          execFileSync(
            'secret-tool',
            ['clear', 'service', SERVICE_NAME, 'account', k],
            { stdio: 'ignore' }
          );
        } catch {
          // ignore
        }
      },
      has: (k) => {
        if (process.env[ENV_MAP[k]]) return true;
        try {
          const out = execFileSync(
            'secret-tool',
            ['lookup', 'service', SERVICE_NAME, 'account', k],
            { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
          ).trim();
          return out.length > 0;
        } catch {
          return false;
        }
      },
      backend: () => 'linux-libsecret'
    };
  }

  const fallbackPath = path.join(os.homedir(), '.okship', 'credentials.json');
  return {
    get: (k) => process.env[ENV_MAP[k]] || readJsonFile(fallbackPath)[k],
    set: (k, v) => {
      const cur = readJsonFile(fallbackPath);
      cur[k] = v;
      writeJsonFileSecure(fallbackPath, cur);
    },
    delete: (k) => {
      const cur = readJsonFile(fallbackPath);
      delete cur[k];
      writeJsonFileSecure(fallbackPath, cur);
    },
    has: (k) => Boolean(process.env[ENV_MAP[k]] || readJsonFile(fallbackPath)[k]),
    backend: () => 'file-0600'
  };
}

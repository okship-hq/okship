import { EXIT_CODES, type ExitCode } from './exit-codes.js';

export interface ErrorCodeDef {
  code: string;
  title: string;
  fix: string;
  exit_code: ExitCode;
  retryable: boolean;
  docs_url: string;
}

const DOCS_BASE = 'https://okship.vyrakit.com/errors';

export const ERROR_CODES = {
  E_INPUT_INVALID_SLUG: {
    code: 'E_INPUT_INVALID_SLUG',
    title: 'Invalid project slug',
    fix: 'Use lowercase letters, numbers, and hyphens only (2-48 chars, must start and end with alphanumeric).',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_INVALID_SLUG`
  },
  E_INPUT_INVALID_URL: {
    code: 'E_INPUT_INVALID_URL',
    title: 'Invalid URL',
    fix: 'Provide a valid public http:// or https:// URL.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_INVALID_URL`
  },
  E_INPUT_INVALID_DOMAIN: {
    code: 'E_INPUT_INVALID_DOMAIN',
    title: 'Invalid domain name',
    fix: 'Pass a bare hostname such as app.example.com without protocol or path.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_INVALID_DOMAIN`
  },
  E_INPUT_UNKNOWN_PROVIDER: {
    code: 'E_INPUT_UNKNOWN_PROVIDER',
    title: 'Unsupported provider',
    fix: 'Supported providers in v1 are: github, vercel, cloudflare.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_UNKNOWN_PROVIDER`
  },
  E_INPUT_UNKNOWN_ERROR: {
    code: 'E_INPUT_UNKNOWN_ERROR',
    title: 'Unknown error code',
    fix: 'Run okship schema --json or visit https://okship.vyrakit.com/docs/errors to list valid error codes.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INPUT_UNKNOWN_ERROR`
  },
  E_PROJECT_NOT_INITIALIZED: {
    code: 'E_PROJECT_NOT_INITIALIZED',
    title: 'Project not initialized',
    fix: 'Run okship init <slug> --json in an empty directory or target project root.',
    exit_code: EXIT_CODES.NOT_INITIALIZED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PROJECT_NOT_INITIALIZED`
  },
  E_PROJECT_ALREADY_EXISTS: {
    code: 'E_PROJECT_ALREADY_EXISTS',
    title: 'Target directory already initialized',
    fix: 'Run okship status --json to inspect the existing project, or pick a different slug/directory.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PROJECT_ALREADY_EXISTS`
  },
  E_PRECONDITION_FAILED: {
    code: 'E_PRECONDITION_FAILED',
    title: 'Precondition check failed',
    fix: 'Run okship doctor --json and resolve every check marked pass=false.',
    exit_code: EXIT_CODES.PRECONDITION_FAILED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PRECONDITION_FAILED`
  },
  E_VERCEL_TOKEN_MISSING: {
    code: 'E_VERCEL_TOKEN_MISSING',
    title: 'Vercel credentials not connected',
    fix: 'Run okship connect vercel --json so the human can authorize Vercel via the localhost gate form.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_VERCEL_TOKEN_MISSING`
  },
  E_GITHUB_TOKEN_MISSING: {
    code: 'E_GITHUB_TOKEN_MISSING',
    title: 'GitHub credentials not connected',
    fix: 'Run okship connect github --json so the human can authorize GitHub via Device Flow or the localhost gate form.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_GITHUB_TOKEN_MISSING`
  },
  E_CLOUDFLARE_TOKEN_MISSING: {
    code: 'E_CLOUDFLARE_TOKEN_MISSING',
    title: 'Cloudflare credentials not connected',
    fix: 'Run okship connect cloudflare --json so the human can enter a DNS-scoped API token in the localhost gate form.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_CLOUDFLARE_TOKEN_MISSING`
  },
  E_GATE_NOT_FOUND: {
    code: 'E_GATE_NOT_FOUND',
    title: 'Gate not found',
    fix: 'Run okship gates --json to list active gates and their IDs.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_GATE_NOT_FOUND`
  },
  E_GATE_DENIED: {
    code: 'E_GATE_DENIED',
    title: 'Gate denied by human',
    fix: 'Respect the denial. Explain the impact and ask the user how they would like to proceed.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_CONFIRM,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_GATE_DENIED`
  },
  E_GATE_EXPIRED: {
    code: 'E_GATE_EXPIRED',
    title: 'Gate timed out or expired',
    fix: 'Re-run the original command to open a fresh approval gate and share the new URL with the user.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_GATE_EXPIRED`
  },
  E_PROVIDER_UNAVAILABLE: {
    code: 'E_PROVIDER_UNAVAILABLE',
    title: 'Provider temporarily unavailable',
    fix: 'Wait retry_after_s seconds and retry the command. Commands are idempotent.',
    exit_code: EXIT_CODES.PROVIDER_UNAVAILABLE,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_PROVIDER_UNAVAILABLE`
  },
  E_PROVIDER_REJECTED: {
    code: 'E_PROVIDER_REJECTED',
    title: 'Provider rejected the request',
    fix: 'Inspect error.provider_message, fix the configuration or token scope, and retry.',
    exit_code: EXIT_CODES.PROVIDER_REJECTED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_PROVIDER_REJECTED`
  },
  E_DNS_NOT_PROPAGATED: {
    code: 'E_DNS_NOT_PROPAGATED',
    title: 'DNS records not propagated yet',
    fix: 'Ensure the instructed A/CNAME records exist at your DNS provider, wait a few minutes, and retry domain add.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_INPUT,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_DNS_NOT_PROPAGATED`
  },
  E_AUDIT_SSRF_BLOCKED: {
    code: 'E_AUDIT_SSRF_BLOCKED',
    title: 'URL blocked by SSRF guard',
    fix: 'Only public internet hostnames are allowed. Private, loopback, link-local, and metadata IPs are rejected.',
    exit_code: EXIT_CODES.INVALID_INPUT,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_AUDIT_SSRF_BLOCKED`
  },
  E_AUDIT_FETCH_FAILED: {
    code: 'E_AUDIT_FETCH_FAILED',
    title: 'Audit target unreachable',
    fix: 'Confirm the site is live and reachable over HTTPS, then retry okship audit.',
    exit_code: EXIT_CODES.PROVIDER_UNAVAILABLE,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_AUDIT_FETCH_FAILED`
  },
  E_AUDIT_FAILED: {
    code: 'E_AUDIT_FAILED',
    title: 'Audit score below threshold',
    fix: 'Fix each failed check using its fix field in data.checks and re-run okship audit --json.',
    exit_code: EXIT_CODES.PRECONDITION_FAILED,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_AUDIT_FAILED`
  },
  E_CLOUD_NOT_LOGGED_IN: {
    code: 'E_CLOUD_NOT_LOGGED_IN',
    title: 'Not signed in to okship cloud',
    fix: 'Run okship login --json for optional phone approvals and receipts, or continue using local gates.',
    exit_code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    retryable: true,
    docs_url: `${DOCS_BASE}/E_CLOUD_NOT_LOGGED_IN`
  },
  E_INTERNAL_ERROR: {
    code: 'E_INTERNAL_ERROR',
    title: 'Unexpected internal error',
    fix: 'Re-run with --verbose to inspect stderr diagnostics or open an issue at https://github.com/okship-hq/okship/issues.',
    exit_code: EXIT_CODES.INTERNAL,
    retryable: false,
    docs_url: `${DOCS_BASE}/E_INTERNAL_ERROR`
  }
} as const satisfies Record<string, ErrorCodeDef>;

export type ErrorCode = keyof typeof ERROR_CODES;

export function getErrorDef(code: string): ErrorCodeDef | undefined {
  return (ERROR_CODES as Record<string, ErrorCodeDef>)[code];
}

export const ERROR_CODE_LIST: readonly ErrorCodeDef[] = Object.values(ERROR_CODES);

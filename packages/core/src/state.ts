import fs from 'node:fs';
import path from 'node:path';
import {
  PROTOCOL_VERSION,
  ProjectStateSchema,
  type ProjectState,
  type StateGateRef
} from '@okship/protocol';

export const STATE_DIR = '.okship';
export const STATE_FILE = 'state.json';
export const LOCAL_GATES_DIR = 'local-gates';

export function getStatePath(cwd: string): string {
  return path.join(cwd, STATE_DIR, STATE_FILE);
}

export function getLocalGatesDir(cwd: string): string {
  return path.join(cwd, STATE_DIR, LOCAL_GATES_DIR);
}

export function readState(cwd: string): ProjectState | null {
  const filePath = getStatePath(cwd);
  if (!fs.existsSync(filePath)) return null;
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return ProjectStateSchema.parse(raw);
}

export function writeState(cwd: string, state: ProjectState): void {
  const dir = path.join(cwd, STATE_DIR);
  fs.mkdirSync(dir, { recursive: true });
  const next: ProjectState = {
    ...state,
    updated_at: new Date().toISOString()
  };
  const filePath = getStatePath(cwd);
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

export function createInitialState(opts: {
  project: string;
  brand?: string;
  template?: string;
  domain?: string | null;
  indexnowKey?: string;
}): ProjectState {
  const now = new Date().toISOString();
  return {
    okship: PROTOCOL_VERSION,
    project: opts.project,
    brand: opts.brand ?? opts.project,
    template: opts.template ?? 'next-saas',
    created_at: now,
    updated_at: now,
    steps: {
      init: 'done',
      'connect.github': 'pending',
      'connect.vercel': 'pending',
      deploy: 'pending',
      domain: 'pending',
      audit: 'pending',
      launch: 'pending'
    },
    resources: {
      github_repo: null,
      vercel_project_id: null,
      vercel_url: null,
      domain: opts.domain ?? null,
      indexnow_key: opts.indexnowKey ?? null
    },
    gates: [],
    last_run_id: null,
    pending_resume: null
  };
}

export function upsertGateRef(state: ProjectState, gateRef: StateGateRef): ProjectState {
  const idx = state.gates.findIndex((g) => g.id === gateRef.id);
  const gates = [...state.gates];
  if (idx >= 0) {
    gates[idx] = gateRef;
  } else {
    gates.unshift(gateRef);
  }
  return { ...state, gates: gates.slice(0, 50) };
}

export function ensureGitignoreEntry(cwd: string, entry: string): void {
  const gitignorePath = path.join(cwd, '.gitignore');
  const existing = fs.existsSync(gitignorePath)
    ? fs.readFileSync(gitignorePath, 'utf8')
    : '';
  const lines = existing.split(/\r?\n/);
  if (!lines.some((l) => l.trim() === entry)) {
    const prefix = existing.length && !existing.endsWith('\n') ? '\n' : '';
    fs.writeFileSync(gitignorePath, `${existing}${prefix}${entry}\n`, 'utf8');
  }
}

export function saveLatestAudit(cwd: string, audit: unknown): string {
  const dir = path.join(cwd, STATE_DIR);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'latest-audit.json');
  fs.writeFileSync(filePath, JSON.stringify(audit, null, 2) + '\n', 'utf8');
  return filePath;
}

export function readLatestAudit(cwd: string): unknown | null {
  const filePath = path.join(cwd, STATE_DIR, 'latest-audit.json');
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

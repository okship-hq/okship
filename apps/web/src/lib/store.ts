import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AuditResult, GateRisk, GateStatus, GateType } from '@okship/protocol';
import { makeGateId, makeId, makeUserCode } from '@okship/protocol';

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface StoredDevice {
  id: string;
  user_id: string;
  name: string;
  token_hash: string;
  scopes: string[];
  created_at: string;
  last_seen_at: string;
  revoked_at: string | null;
}

export interface StoredGate {
  id: string;
  user_id: string | null;
  device_id: string | null;
  type: GateType;
  provider: string;
  title: string;
  reason: string;
  risk: GateRisk;
  status: GateStatus;
  cloud_url: string;
  expires_at: string;
  decided_at: string | null;
  decided_by: string | null;
  decision_note: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface StoredDeviceAuth {
  device_code: string;
  user_code: string;
  device_name: string;
  status: 'pending' | 'approved' | 'denied' | 'expired';
  user_id: string | null;
  issued_token: string | null;
  expires_at: string;
  created_at: string;
}

export interface StoredReceipt {
  id: string;
  user_id: string | null;
  gate_id: string | null;
  device_id: string | null;
  event_type: string;
  summary: string;
  amount_usd: number;
  created_at: string;
}

export interface StoredAudit {
  id: string;
  url: string;
  score: number;
  grade: AuditResult['grade'];
  result: AuditResult;
  created_at: string;
}

export interface StoredWaitlist {
  id: string;
  email: string;
  use_case: string;
  will_pay?: 'yes' | 'maybe' | 'no' | null;
  source: string;
  created_at: string;
}

interface StoreShape {
  users: StoredUser[];
  devices: StoredDevice[];
  gates: StoredGate[];
  device_auths: StoredDeviceAuth[];
  receipts: StoredReceipt[];
  audits: StoredAudit[];
  waitlist: StoredWaitlist[];
}

const EMPTY_STORE: StoreShape = {
  users: [],
  devices: [],
  gates: [],
  device_auths: [],
  receipts: [],
  audits: [],
  waitlist: []
};

const DATA_FILE = path.join(process.cwd(), '.data', 'store.json');

function loadStore(): StoreShape {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return { ...EMPTY_STORE, ...(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<StoreShape>) };
    }
  } catch {
    // fall through
  }
  return structuredClone(EMPTY_STORE);
}

function saveStore(store: StoreShape): void {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true, mode: 0o700 });
    const tmp = `${DATA_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    // read-only serverless fs falls back to memory for the lifetime of the isolate
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function upsertUserByEmail(email: string, name?: string): StoredUser {
  const store = loadStore();
  const normalized = email.trim().toLowerCase();
  const existing = store.users.find((u) => u.email === normalized);
  if (existing) return existing;
  const user: StoredUser = {
    id: makeId('usr'),
    email: normalized,
    name: name?.trim() || normalized.split('@')[0] || 'Builder',
    created_at: new Date().toISOString()
  };
  store.users.push(user);
  saveStore(store);
  return user;
}

export function getUserById(id: string): StoredUser | null {
  return loadStore().users.find((u) => u.id === id) ?? null;
}

export function createDeviceAuth(deviceName: string, origin: string): {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
} {
  const store = loadStore();
  const device_code = makeId('devc');
  const user_code = makeUserCode();
  const expires_in = 600;
  store.device_auths.unshift({
    device_code,
    user_code,
    device_name: deviceName || 'cli-device',
    status: 'pending',
    user_id: null,
    issued_token: null,
    expires_at: new Date(Date.now() + expires_in * 1000).toISOString(),
    created_at: new Date().toISOString()
  });
  saveStore(store);
  return {
    device_code,
    user_code,
    verification_uri: `${origin}/device?code=${encodeURIComponent(user_code)}`,
    expires_in,
    interval: 2
  };
}

export function approveDeviceByUserCode(userCode: string, userId: string): StoredDevice | null {
  const store = loadStore();
  const normalized = userCode.trim().toUpperCase();
  const auth = store.device_auths.find(
    (a) => a.user_code === normalized && a.status === 'pending' && Date.parse(a.expires_at) > Date.now()
  );
  if (!auth) return null;

  const rawToken = `okship_dev_${crypto.randomBytes(24).toString('hex')}`;
  const now = new Date().toISOString();
  const device: StoredDevice = {
    id: makeId('dev'),
    user_id: userId,
    name: auth.device_name,
    token_hash: hashToken(rawToken),
    scopes: ['gates:write', 'gates:read', 'audit:read'],
    created_at: now,
    last_seen_at: now,
    revoked_at: null
  };
  store.devices.unshift(device);
  auth.status = 'approved';
  auth.user_id = userId;
  auth.issued_token = rawToken;
  store.receipts.unshift({
    id: makeId('rcp'),
    user_id: userId,
    gate_id: null,
    device_id: device.id,
    event_type: 'device.authorized',
    summary: `Authorized CLI device "${device.name}" (${auth.user_code})`,
    amount_usd: 0,
    created_at: now
  });
  saveStore(store);
  return device;
}

export function pollDeviceToken(deviceCode: string):
  | { status: 'approved'; access_token: string; device_id: string }
  | { status: 'pending' | 'denied' | 'expired' | 'not_found' } {
  const store = loadStore();
  const auth = store.device_auths.find((a) => a.device_code === deviceCode);
  if (!auth) return { status: 'not_found' };
  if (Date.parse(auth.expires_at) < Date.now()) return { status: 'expired' };
  if (auth.status === 'approved') {
    if (!auth.issued_token) return { status: 'expired' };
    const token = auth.issued_token;
    auth.issued_token = null; // one-time pickup
    saveStore(store);
    const dev = store.devices.find((d) => d.token_hash === hashToken(token));
    return { status: 'approved', access_token: token, device_id: dev?.id ?? '' };
  }
  return { status: auth.status };
}

export function verifyDeviceToken(rawToken: string): StoredDevice | null {
  const store = loadStore();
  const h = hashToken(rawToken);
  const dev = store.devices.find((d) => d.token_hash === h && !d.revoked_at);
  if (!dev) return null;
  dev.last_seen_at = new Date().toISOString();
  saveStore(store);
  return dev;
}

export function listDevicesForUser(userId: string): Omit<StoredDevice, 'token_hash'>[] {
  return loadStore()
    .devices.filter((d) => d.user_id === userId)
    .map(({ token_hash: _t, ...rest }) => rest);
}

export function revokeDevice(userId: string, deviceId: string): boolean {
  const store = loadStore();
  const dev = store.devices.find((d) => d.id === deviceId && d.user_id === userId);
  if (!dev) return false;
  dev.revoked_at = new Date().toISOString();
  store.receipts.unshift({
    id: makeId('rcp'),
    user_id: userId,
    gate_id: null,
    device_id: dev.id,
    event_type: 'device.revoked',
    summary: `Revoked CLI device "${dev.name}"`,
    amount_usd: 0,
    created_at: new Date().toISOString()
  });
  saveStore(store);
  return true;
}

export function createCloudGate(input: {
  userId: string | null;
  deviceId: string | null;
  type: GateType;
  provider: string;
  title: string;
  reason: string;
  risk: GateRisk;
  metadata?: Record<string, unknown>;
  origin: string;
}): StoredGate {
  const store = loadStore();
  const id = makeGateId();
  const now = new Date();
  const gate: StoredGate = {
    id,
    user_id: input.userId,
    device_id: input.deviceId,
    type: input.type,
    provider: input.provider,
    title: input.title,
    reason: input.reason,
    risk: input.risk,
    status: 'pending',
    cloud_url: `${input.origin}/approve/${id}`,
    expires_at: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
    decided_at: null,
    decided_by: null,
    decision_note: null,
    metadata: input.metadata ?? {},
    created_at: now.toISOString()
  };
  store.gates.unshift(gate);
  store.receipts.unshift({
    id: makeId('rcp'),
    user_id: input.userId,
    gate_id: id,
    device_id: input.deviceId,
    event_type: 'gate.created',
    summary: `Requested ${input.type} approval (${input.risk} risk): ${input.title}`,
    amount_usd: 0,
    created_at: now.toISOString()
  });
  saveStore(store);
  return gate;
}

export function getGateById(id: string): StoredGate | null {
  const store = loadStore();
  const gate = store.gates.find((g) => g.id === id) ?? null;
  if (gate && gate.status === 'pending' && Date.parse(gate.expires_at) < Date.now()) {
    gate.status = 'expired';
    saveStore(store);
  }
  return gate;
}

export function listGatesForUser(userId: string): StoredGate[] {
  return loadStore().gates.filter((g) => g.user_id === userId || g.user_id === null).slice(0, 50);
}

export function decideGate(
  id: string,
  decision: 'approved' | 'denied',
  userId: string,
  note?: string
): StoredGate | null {
  const store = loadStore();
  const gate = store.gates.find((g) => g.id === id);
  if (!gate) return null;
  if (gate.status !== 'pending') return gate;
  if (Date.parse(gate.expires_at) < Date.now()) {
    gate.status = 'expired';
    saveStore(store);
    return gate;
  }
  const now = new Date().toISOString();
  gate.status = decision;
  gate.decided_at = now;
  gate.decided_by = userId;
  gate.decision_note = note ?? null;
  store.receipts.unshift({
    id: makeId('rcp'),
    user_id: userId,
    gate_id: id,
    device_id: gate.device_id,
    event_type: decision === 'approved' ? 'gate.approved' : 'gate.denied',
    summary: `${decision === 'approved' ? 'Approved' : 'Denied'} "${gate.title}"`,
    amount_usd: 0,
    created_at: now
  });
  saveStore(store);
  return gate;
}

export function listReceiptsForUser(userId: string): StoredReceipt[] {
  return loadStore().receipts.filter((r) => r.user_id === userId || r.user_id === null).slice(0, 100);
}

export function saveAudit(result: AuditResult): StoredAudit {
  const store = loadStore();
  const rec: StoredAudit = {
    id: makeId('aud'),
    url: result.url,
    score: result.score,
    grade: result.grade,
    result,
    created_at: new Date().toISOString()
  };
  store.audits.unshift(rec);
  store.audits = store.audits.slice(0, 200);
  saveStore(store);
  return rec;
}

export function getAuditById(id: string): StoredAudit | null {
  return loadStore().audits.find((a) => a.id === id) ?? null;
}

export function addToWaitlist(
  email: string,
  useCase = '',
  source = 'pricing',
  willPay?: 'yes' | 'maybe' | 'no'
): StoredWaitlist {
  const store = loadStore();
  const normalized = email.trim().toLowerCase();
  const existing = store.waitlist.find((w) => w.email === normalized);
  if (existing) {
    if (willPay) {
      existing.will_pay = willPay;
      saveStore(store);
    }
    return existing;
  }
  const entry: StoredWaitlist = {
    id: makeId('wl'),
    email: normalized,
    use_case: useCase.trim().slice(0, 400),
    will_pay: willPay ?? null,
    source,
    created_at: new Date().toISOString()
  };
  store.waitlist.unshift(entry);
  saveStore(store);
  return entry;
}

// Simple fixed-window in-memory rate limiter (swap for Upstash Redis in multi-region prod)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, max: number, windowMs: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: max - 1 };
  }
  if (bucket.count >= max) {
    return { allowed: false, remaining: 0 };
  }
  bucket.count += 1;
  return { allowed: true, remaining: max - bucket.count };
}

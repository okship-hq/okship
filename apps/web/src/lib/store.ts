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

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

export function getStorageBackend(): 'upstash-redis' | 'local-file' {
  return redisConfig() ? 'upstash-redis' : 'local-file';
}

async function rcmd<T = unknown>(...args: (string | number)[]): Promise<T | null> {
  const cfg = redisConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${cfg.token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify(args),
    cache: 'no-store'
  });
  if (!res.ok) {
    throw new Error(`Redis REST error: HTTP ${res.status}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

function loadLocalStore(): StoreShape {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return { ...EMPTY_STORE, ...(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<StoreShape>) };
    }
  } catch {
    // ignore
  }
  return structuredClone(EMPTY_STORE);
}

function saveLocalStore(store: StoreShape): void {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true, mode: 0o700 });
    const tmp = `${DATA_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    // ignore read-only fs
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function upsertUserByEmail(email: string, name?: string): Promise<StoredUser> {
  const normalized = email.trim().toLowerCase();
  if (redisConfig()) {
    const existingId = await rcmd<string>('HGET', 'okship:users_by_email', normalized);
    if (existingId) {
      const raw = await rcmd<string>('GET', `okship:user:${existingId}`);
      if (raw) return JSON.parse(raw) as StoredUser;
    }
    const user: StoredUser = {
      id: makeId('usr'),
      email: normalized,
      name: name?.trim() || normalized.split('@')[0] || 'Builder',
      created_at: new Date().toISOString()
    };
    await rcmd('SET', `okship:user:${user.id}`, JSON.stringify(user));
    await rcmd('HSET', 'okship:users_by_email', normalized, user.id);
    return user;
  }

  const store = loadLocalStore();
  const existing = store.users.find((u) => u.email === normalized);
  if (existing) return existing;
  const user: StoredUser = {
    id: makeId('usr'),
    email: normalized,
    name: name?.trim() || normalized.split('@')[0] || 'Builder',
    created_at: new Date().toISOString()
  };
  store.users.push(user);
  saveLocalStore(store);
  return user;
}

export async function getUserById(id: string): Promise<StoredUser | null> {
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:user:${id}`);
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  }
  return loadLocalStore().users.find((u) => u.id === id) ?? null;
}

export async function createDeviceAuth(
  deviceName: string,
  origin: string
): Promise<{
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}> {
  const device_code = makeId('devc');
  const user_code = makeUserCode();
  const expires_in = 600;
  const rec: StoredDeviceAuth = {
    device_code,
    user_code,
    device_name: deviceName || 'cli-device',
    status: 'pending',
    user_id: null,
    issued_token: null,
    expires_at: new Date(Date.now() + expires_in * 1000).toISOString(),
    created_at: new Date().toISOString()
  };

  if (redisConfig()) {
    await rcmd('SET', `okship:devc:${device_code}`, JSON.stringify(rec), 'EX', expires_in + 60);
    await rcmd('SET', `okship:ucode:${user_code}`, device_code, 'EX', expires_in + 60);
  } else {
    const store = loadLocalStore();
    store.device_auths.unshift(rec);
    saveLocalStore(store);
  }

  return {
    device_code,
    user_code,
    verification_uri: `${origin}/device?code=${encodeURIComponent(user_code)}`,
    expires_in,
    interval: 2
  };
}

export async function approveDeviceByUserCode(userCode: string, userId: string): Promise<StoredDevice | null> {
  const normalized = userCode.trim().toUpperCase();
  const rawToken = `okship_dev_${crypto.randomBytes(24).toString('hex')}`;
  const now = new Date().toISOString();

  if (redisConfig()) {
    const devCode = await rcmd<string>('GET', `okship:ucode:${normalized}`);
    if (!devCode) return null;
    const raw = await rcmd<string>('GET', `okship:devc:${devCode}`);
    if (!raw) return null;
    const auth = JSON.parse(raw) as StoredDeviceAuth;
    if (auth.status !== 'pending' || Date.parse(auth.expires_at) <= Date.now()) return null;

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
    auth.status = 'approved';
    auth.user_id = userId;
    auth.issued_token = rawToken;
    await rcmd('SET', `okship:devc:${devCode}`, JSON.stringify(auth), 'EX', 600);
    await rcmd('SET', `okship:device:${device.id}`, JSON.stringify(device));
    await rcmd('SET', `okship:tok:${device.token_hash}`, device.id);
    await rcmd('LPUSH', `okship:user_devices:${userId}`, device.id);
    await appendReceiptRedis({
      id: makeId('rcp'),
      user_id: userId,
      gate_id: null,
      device_id: device.id,
      event_type: 'device.authorized',
      summary: `Authorized CLI device "${device.name}" (${auth.user_code})`,
      amount_usd: 0,
      created_at: now
    });
    return device;
  }

  const store = loadLocalStore();
  const auth = store.device_auths.find(
    (a) => a.user_code === normalized && a.status === 'pending' && Date.parse(a.expires_at) > Date.now()
  );
  if (!auth) return null;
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
  saveLocalStore(store);
  return device;
}

export async function pollDeviceToken(deviceCode: string): Promise<
  | { status: 'approved'; access_token: string; device_id: string }
  | { status: 'pending' | 'denied' | 'expired' | 'not_found' }
> {
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:devc:${deviceCode}`);
    if (!raw) return { status: 'not_found' };
    const auth = JSON.parse(raw) as StoredDeviceAuth;
    if (Date.parse(auth.expires_at) < Date.now()) return { status: 'expired' };
    if (auth.status === 'approved') {
      if (!auth.issued_token) return { status: 'expired' };
      const token = auth.issued_token;
      auth.issued_token = null;
      await rcmd('SET', `okship:devc:${deviceCode}`, JSON.stringify(auth), 'EX', 60);
      const devId = (await rcmd<string>('GET', `okship:tok:${hashToken(token)}`)) ?? '';
      return { status: 'approved', access_token: token, device_id: devId };
    }
    return { status: auth.status };
  }

  const store = loadLocalStore();
  const auth = store.device_auths.find((a) => a.device_code === deviceCode);
  if (!auth) return { status: 'not_found' };
  if (Date.parse(auth.expires_at) < Date.now()) return { status: 'expired' };
  if (auth.status === 'approved') {
    if (!auth.issued_token) return { status: 'expired' };
    const token = auth.issued_token;
    auth.issued_token = null;
    saveLocalStore(store);
    const dev = store.devices.find((d) => d.token_hash === hashToken(token));
    return { status: 'approved', access_token: token, device_id: dev?.id ?? '' };
  }
  return { status: auth.status };
}

export async function verifyDeviceToken(rawToken: string): Promise<StoredDevice | null> {
  const h = hashToken(rawToken);
  if (redisConfig()) {
    const devId = await rcmd<string>('GET', `okship:tok:${h}`);
    if (!devId) return null;
    const raw = await rcmd<string>('GET', `okship:device:${devId}`);
    if (!raw) return null;
    const dev = JSON.parse(raw) as StoredDevice;
    if (dev.revoked_at) return null;
    dev.last_seen_at = new Date().toISOString();
    await rcmd('SET', `okship:device:${devId}`, JSON.stringify(dev));
    return dev;
  }

  const store = loadLocalStore();
  const dev = store.devices.find((d) => d.token_hash === h && !d.revoked_at);
  if (!dev) return null;
  dev.last_seen_at = new Date().toISOString();
  saveLocalStore(store);
  return dev;
}

export async function listDevicesForUser(userId: string): Promise<Omit<StoredDevice, 'token_hash'>[]> {
  if (redisConfig()) {
    const ids = (await rcmd<string[]>('LRANGE', `okship:user_devices:${userId}`, 0, 49)) ?? [];
    const out: Omit<StoredDevice, 'token_hash'>[] = [];
    for (const id of ids) {
      const raw = await rcmd<string>('GET', `okship:device:${id}`);
      if (!raw) continue;
      const { token_hash: _t, ...rest } = JSON.parse(raw) as StoredDevice;
      out.push(rest);
    }
    return out;
  }
  return loadLocalStore()
    .devices.filter((d) => d.user_id === userId)
    .map(({ token_hash: _t, ...rest }) => rest);
}

export async function revokeDevice(userId: string, deviceId: string): Promise<boolean> {
  const now = new Date().toISOString();
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:device:${deviceId}`);
    if (!raw) return false;
    const dev = JSON.parse(raw) as StoredDevice;
    if (dev.user_id !== userId) return false;
    dev.revoked_at = now;
    await rcmd('SET', `okship:device:${deviceId}`, JSON.stringify(dev));
    await appendReceiptRedis({
      id: makeId('rcp'),
      user_id: userId,
      gate_id: null,
      device_id: dev.id,
      event_type: 'device.revoked',
      summary: `Revoked CLI device "${dev.name}"`,
      amount_usd: 0,
      created_at: now
    });
    return true;
  }

  const store = loadLocalStore();
  const dev = store.devices.find((d) => d.id === deviceId && d.user_id === userId);
  if (!dev) return false;
  dev.revoked_at = now;
  store.receipts.unshift({
    id: makeId('rcp'),
    user_id: userId,
    gate_id: null,
    device_id: dev.id,
    event_type: 'device.revoked',
    summary: `Revoked CLI device "${dev.name}"`,
    amount_usd: 0,
    created_at: now
  });
  saveLocalStore(store);
  return true;
}

async function appendReceiptRedis(rcp: StoredReceipt): Promise<void> {
  const key = rcp.user_id ? `okship:receipts:${rcp.user_id}` : 'okship:receipts:global';
  await rcmd('LPUSH', key, JSON.stringify(rcp));
  await rcmd('LTRIM', key, 0, 99);
}

export async function createCloudGate(input: {
  userId: string | null;
  deviceId: string | null;
  type: GateType;
  provider: string;
  title: string;
  reason: string;
  risk: GateRisk;
  metadata?: Record<string, unknown>;
  origin: string;
}): Promise<StoredGate> {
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

  if (redisConfig()) {
    await rcmd('SET', `okship:gate:${id}`, JSON.stringify(gate), 'EX', 60 * 60 * 24 * 7);
    if (input.userId) {
      await rcmd('LPUSH', `okship:user_gates:${input.userId}`, id);
      await rcmd('LTRIM', `okship:user_gates:${input.userId}`, 0, 49);
    }
    await appendReceiptRedis({
      id: makeId('rcp'),
      user_id: input.userId,
      gate_id: id,
      device_id: input.deviceId,
      event_type: 'gate.created',
      summary: `Requested ${input.type} approval (${input.risk} risk): ${input.title}`,
      amount_usd: 0,
      created_at: now.toISOString()
    });
    return gate;
  }

  const store = loadLocalStore();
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
  saveLocalStore(store);
  return gate;
}

export async function getGateById(id: string): Promise<StoredGate | null> {
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:gate:${id}`);
    if (!raw) return null;
    const gate = JSON.parse(raw) as StoredGate;
    if (gate.status === 'pending' && Date.parse(gate.expires_at) < Date.now()) {
      gate.status = 'expired';
      await rcmd('SET', `okship:gate:${id}`, JSON.stringify(gate), 'EX', 60 * 60 * 24 * 7);
    }
    return gate;
  }
  const store = loadLocalStore();
  const gate = store.gates.find((g) => g.id === id) ?? null;
  if (gate && gate.status === 'pending' && Date.parse(gate.expires_at) < Date.now()) {
    gate.status = 'expired';
    saveLocalStore(store);
  }
  return gate;
}

export async function listGatesForUser(userId: string): Promise<StoredGate[]> {
  if (redisConfig()) {
    const ids = (await rcmd<string[]>('LRANGE', `okship:user_gates:${userId}`, 0, 49)) ?? [];
    const out: StoredGate[] = [];
    for (const id of ids) {
      const g = await getGateById(id);
      if (g) out.push(g);
    }
    return out;
  }
  return loadLocalStore().gates.filter((g) => g.user_id === userId || g.user_id === null).slice(0, 50);
}

export async function decideGate(
  id: string,
  decision: 'approved' | 'denied',
  userId: string,
  note?: string
): Promise<StoredGate | null> {
  if (redisConfig()) {
    const gate = await getGateById(id);
    if (!gate) return null;
    if (gate.status !== 'pending') return gate;
    const now = new Date().toISOString();
    gate.status = decision;
    gate.decided_at = now;
    gate.decided_by = userId;
    gate.decision_note = note ?? null;
    await rcmd('SET', `okship:gate:${id}`, JSON.stringify(gate), 'EX', 60 * 60 * 24 * 7);
    await appendReceiptRedis({
      id: makeId('rcp'),
      user_id: userId,
      gate_id: id,
      device_id: gate.device_id,
      event_type: decision === 'approved' ? 'gate.approved' : 'gate.denied',
      summary: `${decision === 'approved' ? 'Approved' : 'Denied'} "${gate.title}"`,
      amount_usd: 0,
      created_at: now
    });
    return gate;
  }

  const store = loadLocalStore();
  const gate = store.gates.find((g) => g.id === id);
  if (!gate) return null;
  if (gate.status !== 'pending') return gate;
  if (Date.parse(gate.expires_at) < Date.now()) {
    gate.status = 'expired';
    saveLocalStore(store);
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
  saveLocalStore(store);
  return gate;
}

export async function listReceiptsForUser(userId: string): Promise<StoredReceipt[]> {
  if (redisConfig()) {
    const raw = (await rcmd<string[]>('LRANGE', `okship:receipts:${userId}`, 0, 99)) ?? [];
    return raw.map((r) => JSON.parse(r) as StoredReceipt);
  }
  return loadLocalStore().receipts.filter((r) => r.user_id === userId || r.user_id === null).slice(0, 100);
}

export async function saveAudit(result: AuditResult): Promise<StoredAudit> {
  const rec: StoredAudit = {
    id: makeId('aud'),
    url: result.url,
    score: result.score,
    grade: result.grade,
    result,
    created_at: new Date().toISOString()
  };

  if (redisConfig()) {
    await rcmd('SET', `okship:audit:${rec.id}`, JSON.stringify(rec), 'EX', 60 * 60 * 24 * 30);
    return rec;
  }

  const store = loadLocalStore();
  store.audits.unshift(rec);
  store.audits = store.audits.slice(0, 200);
  saveLocalStore(store);
  return rec;
}

export async function getAuditById(id: string): Promise<StoredAudit | null> {
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:audit:${id}`);
    return raw ? (JSON.parse(raw) as StoredAudit) : null;
  }
  return loadLocalStore().audits.find((a) => a.id === id) ?? null;
}

export async function addToWaitlist(
  email: string,
  useCase = '',
  source = 'pricing',
  willPay?: 'yes' | 'maybe' | 'no'
): Promise<StoredWaitlist> {
  const normalized = email.trim().toLowerCase();
  if (redisConfig()) {
    const existingRaw = await rcmd<string>('HGET', 'okship:waitlist', normalized);
    if (existingRaw) {
      const existing = JSON.parse(existingRaw) as StoredWaitlist;
      if (willPay) {
        existing.will_pay = willPay;
        await rcmd('HSET', 'okship:waitlist', normalized, JSON.stringify(existing));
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
    await rcmd('HSET', 'okship:waitlist', normalized, JSON.stringify(entry));
    return entry;
  }

  const store = loadLocalStore();
  const existing = store.waitlist.find((w) => w.email === normalized);
  if (existing) {
    if (willPay) {
      existing.will_pay = willPay;
      saveLocalStore(store);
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
  saveLocalStore(store);
  return entry;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(
  key: string,
  max: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number }> {
  if (redisConfig()) {
    try {
      const rkey = `okship:rl:${key}`;
      const count = (await rcmd<number>('INCR', rkey)) ?? 1;
      if (count === 1) {
        await rcmd('PEXPIRE', rkey, windowMs);
      }
      return { allowed: count <= max, remaining: Math.max(0, max - count) };
    } catch {
      // fall through to memory limiter on transient Redis blip
    }
  }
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

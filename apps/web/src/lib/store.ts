import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AuditResult, GateRisk, GateStatus, GateType } from '@okship/protocol';
import type { VisibilityRadarResult } from '@okship/core';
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

export function extractDomainSlug(urlOrHost: string): string {
  const trimmed = urlOrHost.trim().toLowerCase();
  if (!trimmed) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return trimmed.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] ?? '';
  }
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
  const domain = extractDomainSlug(result.final_url || result.url);

  if (redisConfig()) {
    await rcmd('SET', `okship:audit:${rec.id}`, JSON.stringify(rec), 'EX', 60 * 60 * 24 * 30);
    if (domain) {
      await rcmd('SET', `okship:audit_domain:${domain}`, JSON.stringify(rec), 'EX', 60 * 60 * 24 * 30);
    }
    return rec;
  }

  const store = loadLocalStore();
  store.audits.unshift(rec);
  store.audits = store.audits.slice(0, 200);
  saveLocalStore(store);
  return rec;
}

export async function getLatestAuditByDomain(domainOrUrl: string): Promise<StoredAudit | null> {
  const domain = extractDomainSlug(domainOrUrl);
  if (!domain) return null;
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:audit_domain:${domain}`);
    return raw ? (JSON.parse(raw) as StoredAudit) : null;
  }
  return (
    loadLocalStore().audits.find(
      (a) => extractDomainSlug(a.result.final_url || a.url) === domain
    ) ?? null
  );
}

export async function getAuditById(id: string): Promise<StoredAudit | null> {
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', `okship:audit:${id}`);
    return raw ? (JSON.parse(raw) as StoredAudit) : null;
  }
  return loadLocalStore().audits.find((a) => a.id === id) ?? null;
}

const memoryVisibilityCache = new Map<string, { report: VisibilityRadarResult; expiresAt: number }>();
let memoryCreditsEmptyUntil = 0;
const memoryPaidBudget = new Map<string, number>();

function visibilityCacheKey(domain: string, query?: string): string {
  const cleanDomain = extractDomainSlug(domain);
  const q = (query ?? '').trim().toLowerCase();
  if (!q) return `okship:vis:${cleanDomain}:default`;
  const h = crypto.createHash('sha256').update(q).digest('hex').slice(0, 12);
  return `okship:vis:${cleanDomain}:${h}`;
}

export async function saveVisibilityReport(
  report: VisibilityRadarResult,
  customQuery?: string
): Promise<void> {
  const domain = extractDomainSlug(report.domain || report.final_url);
  if (!domain) return;
  const specificKey = visibilityCacheKey(domain, customQuery);
  const latestKey = `okship:vis_latest:${domain}`;
  const ttlSec = 60 * 60 * 24; // 24 hours cache to keep API costs near $0

  if (redisConfig()) {
    const json = JSON.stringify(report);
    await rpipeline([
      ['SET', specificKey, json, 'EX', ttlSec],
      ['SET', latestKey, json, 'EX', ttlSec * 7]
    ]);
    return;
  }
  const expiresAt = Date.now() + ttlSec * 1000;
  memoryVisibilityCache.set(specificKey, { report, expiresAt });
  memoryVisibilityCache.set(latestKey, { report, expiresAt });
}

export async function getCachedVisibilityReport(
  domainOrUrl: string,
  customQuery?: string
): Promise<VisibilityRadarResult | null> {
  const domain = extractDomainSlug(domainOrUrl);
  if (!domain) return null;
  const key = customQuery !== undefined ? visibilityCacheKey(domain, customQuery) : `okship:vis_latest:${domain}`;
  if (redisConfig()) {
    const raw = await rcmd<string>('GET', key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as VisibilityRadarResult;
    } catch {
      return null;
    }
  }
  const hit = memoryVisibilityCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.report;
  return null;
}

export async function isPaidCreditsCooldownActive(): Promise<boolean> {
  if (redisConfig()) {
    const v = await rcmd<string>('GET', 'okship:radar:credits_empty');
    return Boolean(v);
  }
  return Date.now() < memoryCreditsEmptyUntil;
}

export async function markPaidCreditsEmpty(): Promise<void> {
  if (redisConfig()) {
    await rcmd('SET', 'okship:radar:credits_empty', '1', 'EX', 1800); // re-check every 30 min automatically
    return;
  }
  memoryCreditsEmptyUntil = Date.now() + 1800_000;
}

export async function checkAndConsumePaidRadarBudget(dailyMax = 60): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  if (redisConfig()) {
    try {
      const key = `okship:radar:paid_scans:${today}`;
      const count = (await rcmd<number>('INCR', key)) ?? 1;
      if (count === 1) {
        await rcmd('EXPIRE', key, 60 * 60 * 26);
      }
      return count <= dailyMax;
    } catch {
      return false;
    }
  }
  const cur = (memoryPaidBudget.get(today) ?? 0) + 1;
  memoryPaidBudget.set(today, cur);
  return cur <= dailyMax;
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

export type TelemetryEventKind = 'pageview' | 'mcp' | 'audit' | 'badge' | 'cli' | 'markdown' | 'action';

export type LifecycleActorType = 'directory_probe' | 'ai_agent' | 'cli_user' | 'web_human';

export type LifecycleStage = 1 | 2 | 3 | 4;

export interface ActorLifecycle {
  actor_id: string;
  actor_type: LifecycleActorType;
  label: string;
  source?: string;
  max_stage: LifecycleStage;
  first_seen_at: string;
  last_seen_at: string;
  total_events: number;
  real_actions: number;
  journey: string[];
}

export interface LifecycleFunnelSummary {
  directory_probes: number;
  real_actors_total: number;
  real_completed_flows: number;
  completion_goal: number;
  stage_1_browse_only: number;
  stage_2_active_trial: number;
  stage_3_scaffold_or_cli: number;
  stage_4_deep_multi_step: number;
  reached_stage_2_plus: number;
  reached_stage_3_plus: number;
  real_actors: ActorLifecycle[];
  probe_actors: ActorLifecycle[];
  actors: ActorLifecycle[];
}

export interface McpRecentCall {
  ts: string;
  agent_id: string;
  client: string;
  ua: string;
  tool: string;
}

export interface TelemetrySummary {
  backend: 'upstash-redis' | 'local-file';
  generated_at: string;
  unique_visitors_all: number;
  unique_visitors_today: number;
  unique_mcp_agents: number;
  waitlist_signups: number;
  registered_users: number;
  totals: Record<TelemetryEventKind, number>;
  today_totals: Record<TelemetryEventKind, number>;
  top_paths: Array<{ key: string; count: number }>;
  top_referers: Array<{ key: string; count: number }>;
  mcp_tools: Array<{ key: string; count: number }>;
  mcp_clients: Array<{ key: string; count: number }>;
  mcp_recent: McpRecentCall[];
  lifecycle: LifecycleFunnelSummary;
}

interface MemoryMetricsShape {
  uvAll: Set<string>;
  uvToday: Map<string, Set<string>>;
  uvMcp: Set<string>;
  totals: Record<TelemetryEventKind, number>;
  daily: Map<string, Record<TelemetryEventKind, number>>;
  paths: Map<string, number>;
  referers: Map<string, number>;
  mcpTools: Map<string, number>;
  mcpClients: Map<string, number>;
  mcpRecent: McpRecentCall[];
  actors: Map<string, ActorLifecycle>;
}

const gMetrics = globalThis as unknown as { __okshipMetrics?: MemoryMetricsShape };
function memMetrics(): MemoryMetricsShape {
  if (!gMetrics.__okshipMetrics) {
    gMetrics.__okshipMetrics = {
      uvAll: new Set(),
      uvToday: new Map(),
      uvMcp: new Set(),
      totals: { pageview: 0, mcp: 0, audit: 0, badge: 0, cli: 0, markdown: 0, action: 0 },
      daily: new Map(),
      paths: new Map(),
      referers: new Map(),
      mcpTools: new Map(),
      mcpClients: new Map(),
      mcpRecent: [],
      actors: new Map()
    };
  }
  return gMetrics.__okshipMetrics;
}

const DIRECTORY_PROBE_PATTERNS = [
  'selfcheck',
  'okship-prewarm',
  'probe',
  'prober',
  'grader',
  'mcpqueen',
  'agent-index',
  'mcp-index',
  'mcpindex',
  'mcplayer',
  'agenttoolindex',
  'agent2tool',
  'level-ai',
  'yozorai',
  'faceabot',
  'prongbot',
  'agentvalcon',
  'collector',
  'verifier',
  'verifymcp',
  'neuronto',
  'lowdown',
  'undici',
  'ainet',
  'alalanet',
  'mcp4copilot',
  'bot',
  'crawler',
  'spider',
  'liveness',
  'catalog',
  'registry',
  'sentineloracle',
  'factanker',
  'aptlynx',
  'contextdog',
  'rankshark',
  'axios/',
  'go-http-client',
  'python-requests',
  'mcpbeat',
  'mcp-observatory',
  'mcpobservatory',
  'glama',
  'smithery',
  'pulsemcp',
  'uptime',
  'pingdom',
  'statuscake',
  'headlesschrome',
  'vercel-screenshot',
  'mozilla/5.0 (compatible)',
  'twitterbot',
  'facebookexternalhit',
  'slackbot',
  'discordbot',
  'linkedinbot',
  'whatsapp',
  'telegrambot',
  'applebot',
  'gptbot',
  'claudebot',
  'perplexitybot',
  'googlebot',
  'bingbot',
  'yandexbot',
  'ahrefsbot',
  'semrushbot'
];

function isInternalSelfTraffic(ua?: string | null): boolean {
  const low = (ua ?? '').toLowerCase();
  return low.includes('okship-selfcheck') || low.includes('okship-prewarm');
}

function isDirectoryOrHealthProbe(clientLabel: string, ua: string): boolean {
  const hay = `${clientLabel} ${ua}`.toLowerCase();
  return DIRECTORY_PROBE_PATTERNS.some((p) => hay.includes(p));
}

function classifyMcpAgentLabel(mcpClient?: string, ua?: string | null): string {
  if (mcpClient && mcpClient.trim()) return mcpClient.trim().slice(0, 64);
  const raw = (ua ?? '').trim();
  if (!raw) return 'unknown-agent';
  const low = raw.toLowerCase();
  if (low.includes('claude-code') || low.includes('claude')) return `Claude (${raw.slice(0, 36)})`;
  if (low.includes('cursor')) return `Cursor (${raw.slice(0, 36)})`;
  if (low.includes('codex') || low.includes('openai')) return `OpenAI/Codex (${raw.slice(0, 36)})`;
  if (low.includes('glama')) return `Glama (${raw.slice(0, 36)})`;
  if (low.includes('smithery')) return `Smithery (${raw.slice(0, 36)})`;
  if (low.includes('pulsemcp')) return `PulseMCP (${raw.slice(0, 36)})`;
  if (low.includes('antigravity') || low.includes('gemini')) return `Gemini/Antigravity (${raw.slice(0, 36)})`;
  if (low.includes('python-httpx') || low.includes('python')) return raw.split(' ')[0]?.slice(0, 40) || 'python-client';
  if (low.includes('node') || low.includes('undici')) return raw.split(' ')[0]?.slice(0, 40) || 'node-mcp-sdk';
  if (low.includes('go-http-client')) return raw.split(' ')[0]?.slice(0, 40) || 'go-mcp-client';
  if (low.includes('curl')) return raw.split(' ')[0]?.slice(0, 40) || 'curl';
  return raw.length > 48 ? `${raw.slice(0, 45)}...` : raw;
}

function classifyWebLabel(ua: string): string {
  const low = ua.toLowerCase();
  if (low.includes('okship-selfcheck') || low.includes('okship-prewarm')) return 'okship-selfcheck-probe';
  if (low.includes('okship-cli')) return ua.slice(0, 48);
  if (low.includes('headlesschrome')) return 'HeadlessChrome Bot';
  if (low.includes('edg/')) return 'Edge Browser';
  if (low.includes('chrome/') && !low.includes('chromium')) return 'Chrome Browser';
  if (low.includes('safari/') && !low.includes('chrome')) return 'Safari Browser';
  if (low.includes('firefox/')) return 'Firefox Browser';
  if (low.includes('curl')) return 'curl CLI';
  return ua.split(' ')[0]?.slice(0, 36) || 'Web Visitor';
}

function computeEventStageAndStep(input: {
  kind: TelemetryEventKind;
  cleanPath: string;
  cleanTool: string;
  targetHint?: string;
}): { stage: LifecycleStage; isRealAction: boolean; stepLabel: string } {
  const hint = input.targetHint ? `(${input.targetHint})` : '';
  if (input.kind === 'cli') {
    const cmd = input.cleanTool.replace(/^cli:/, '') || 'run';
    if (cmd === 'deploy' || cmd === 'connect' || cmd === 'login' || cmd === 'launch' || cmd.startsWith('db') || cmd.startsWith('billing')) {
      return { stage: 4, isRealAction: true, stepLabel: `cli:${cmd}` };
    }
    return { stage: 3, isRealAction: true, stepLabel: `cli:${cmd}` };
  }
  if (input.kind === 'action') {
    const act = input.cleanTool || 'act:click';
    if (act.startsWith('conv:') || act.startsWith('gate:')) {
      return { stage: 4, isRealAction: true, stepLabel: `${act}${hint}` };
    }
    return { stage: 2, isRealAction: true, stepLabel: `${act}${hint}` };
  }
  if (input.kind === 'audit') {
    const dom = input.cleanPath.replace(/^\/report\//, '') || 'site';
    return { stage: 2, isRealAction: true, stepLabel: `web:audit(${dom})` };
  }
  if (input.kind === 'mcp') {
    if (input.cleanTool === 'tool:generate_launch_files') {
      return { stage: 3, isRealAction: true, stepLabel: `${input.cleanTool}${hint}` };
    }
    if (input.cleanTool.startsWith('tool:')) {
      return { stage: 2, isRealAction: true, stepLabel: `${input.cleanTool}${hint}` };
    }
    return { stage: 1, isRealAction: false, stepLabel: input.cleanTool || 'mcp:rpc' };
  }
  if (input.kind === 'pageview') {
    if (input.cleanPath === '/demo' || input.cleanPath.startsWith('/approve') || input.cleanPath.startsWith('/device')) {
      return {
        stage: input.cleanPath === '/demo' ? 2 : 4,
        isRealAction: true,
        stepLabel: `web:${input.cleanPath}`
      };
    }
    return { stage: 1, isRealAction: false, stepLabel: `web:${input.cleanPath || '/'}` };
  }
  if (input.kind === 'markdown') {
    return { stage: 1, isRealAction: false, stepLabel: `doc:${input.cleanPath}` };
  }
  return { stage: 1, isRealAction: false, stepLabel: `badge:${input.cleanPath}` };
}

function mergeActorEvent(
  existing: ActorLifecycle | null,
  params: {
    actorId: string;
    actorType: LifecycleActorType;
    label: string;
    source?: string;
    stage: LifecycleStage;
    isRealAction: boolean;
    stepLabel: string;
    nowIso: string;
  }
): ActorLifecycle {
  const prevReal = existing?.real_actions ?? 0;
  const nextReal = prevReal + (params.isRealAction ? 1 : 0);
  let nextStage: LifecycleStage = Math.max(existing?.max_stage ?? 1, params.stage) as LifecycleStage;
  if (params.actorType !== 'directory_probe' && nextReal >= 3 && nextStage < 4) {
    nextStage = 4;
  }
  let nextType: LifecycleActorType = existing?.actor_type ?? params.actorType;
  if (nextType === 'directory_probe' && params.isRealAction) {
    nextType = 'ai_agent';
  } else if (nextType === 'web_human' && params.actorType === 'cli_user') {
    nextType = 'cli_user';
  }

  const journey = [...(existing?.journey ?? [])];
  if (journey[journey.length - 1] !== params.stepLabel) {
    journey.push(params.stepLabel);
  }
  const trimmedJourney = journey.slice(-8);
  const resolvedSource =
    existing?.source && existing.source !== 'direct'
      ? existing.source
      : params.source || existing?.source || undefined;

  return {
    actor_id: params.actorId,
    actor_type: nextType,
    label:
      params.label && params.label !== 'unknown-agent' && params.label !== 'Web Visitor'
        ? params.label
        : existing?.label || params.label,
    source: resolvedSource,
    max_stage: nextStage,
    first_seen_at: existing?.first_seen_at ?? params.nowIso,
    last_seen_at: params.nowIso,
    total_events: (existing?.total_events ?? 0) + 1,
    real_actions: nextReal,
    journey: trimmedJourney
  };
}

function summarizeLifecycle(
  actorsList: ActorLifecycle[],
  mcpRecentFallback: McpRecentCall[]
): LifecycleFunnelSummary {
  const byId = new Map<string, ActorLifecycle>();
  for (const rawActor of actorsList) {
    // Retroactively ensure self-checks, known bot/probe/collector labels, and SSE-only probes are always classified as directory_probe
    const isSelf = isInternalSelfTraffic(rawActor.label);
    const isKnownProbeLabel = isDirectoryOrHealthProbe(rawActor.label, '');
    const isSseOnlyProbe =
      rawActor.real_actions === 0 &&
      rawActor.journey.length > 0 &&
      rawActor.journey.every((s) => s === 'mcp:sse_probe' || s === 'mcp:rpc');
    const reclassified: ActorLifecycle =
      isSelf || isKnownProbeLabel || isSseOnlyProbe
        ? { ...rawActor, actor_type: 'directory_probe' }
        : rawActor;
    byId.set(reclassified.actor_id, reclassified);
  }
  for (const ev of [...mcpRecentFallback].reverse()) {
    if (!byId.has(ev.agent_id)) {
      const isProbe = isDirectoryOrHealthProbe(ev.client, ev.ua);
      const isTool = ev.tool.startsWith('tool:');
      byId.set(ev.agent_id, {
        actor_id: ev.agent_id,
        actor_type: isProbe && !isTool ? 'directory_probe' : 'ai_agent',
        label: ev.client,
        max_stage: ev.tool === 'tool:generate_launch_files' ? 3 : isTool ? 2 : 1,
        first_seen_at: ev.ts,
        last_seen_at: ev.ts,
        total_events: 1,
        real_actions: isTool ? 1 : 0,
        journey: [ev.tool]
      });
    }
  }

  const all = [...byId.values()];
  let directory_probes = 0;
  let stage_1_browse_only = 0;
  let stage_2_active_trial = 0;
  let stage_3_scaffold_or_cli = 0;
  let stage_4_deep_multi_step = 0;

  const realList: ActorLifecycle[] = [];
  const probeList: ActorLifecycle[] = [];

  for (const a of all) {
    if (a.actor_type === 'directory_probe') {
      directory_probes += 1;
      probeList.push(a);
      continue;
    }
    realList.push(a);
    if (a.max_stage === 1) stage_1_browse_only += 1;
    else if (a.max_stage === 2) stage_2_active_trial += 1;
    else if (a.max_stage === 3) stage_3_scaffold_or_cli += 1;
    else stage_4_deep_multi_step += 1;
  }

  const real_actors_total = realList.length;

  realList.sort((a, b) => {
    if (b.max_stage !== a.max_stage) return b.max_stage - a.max_stage;
    if (b.real_actions !== a.real_actions) return b.real_actions - a.real_actions;
    return b.last_seen_at.localeCompare(a.last_seen_at);
  });
  probeList.sort((a, b) => b.last_seen_at.localeCompare(a.last_seen_at));

  const reached_stage_2_plus = stage_2_active_trial + stage_3_scaffold_or_cli + stage_4_deep_multi_step;
  return {
    directory_probes,
    real_actors_total,
    real_completed_flows: reached_stage_2_plus,
    completion_goal: 100,
    stage_1_browse_only,
    stage_2_active_trial,
    stage_3_scaffold_or_cli,
    stage_4_deep_multi_step,
    reached_stage_2_plus,
    reached_stage_3_plus: stage_3_scaffold_or_cli + stage_4_deep_multi_step,
    real_actors: realList.slice(0, 30),
    probe_actors: probeList.slice(0, 20),
    actors: [...realList.slice(0, 20), ...probeList.slice(0, 10)]
  };
}

function isInternalPreviewHost(host: string): boolean {
  return (
    host === 'okship.vyrakit.com' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    (host !== 'okship-showcase.vercel.app' && host.endsWith('.vercel.app') && host.startsWith('okship-'))
  );
}

function normalizeRefererHost(referer?: string | null): string {
  if (!referer) return 'direct';
  try {
    const host = new URL(referer).hostname.toLowerCase().replace(/^www\./, '');
    if (!host || isInternalPreviewHost(host)) {
      return '';
    }
    if (host === 't.co') return 'x.com (t.co)';
    if (host === 'old.reddit.com' || host === 'out.reddit.com') return 'reddit.com';
    if (host === 'link.juejin.cn') return 'juejin.cn';
    if (host === 'link.zhihu.com') return 'zhihu.com';
    return host;
  } catch {
    return '';
  }
}

function sanitizeMetricPath(rawPath?: string): string {
  if (!rawPath) return '';
  const cleaned = rawPath.split('?')[0]?.trim().slice(0, 100) || '/';
  if (cleaned.startsWith('cli:')) return cleaned;
  return cleaned.startsWith('/') || cleaned.includes('.') ? cleaned : `/${cleaned}`;
}

function parseRedisHash(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw) return out;
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length - 1; i += 2) {
      const k = String(raw[i] ?? '');
      const v = Number(raw[i + 1] ?? 0);
      if (k) out[k] = Number.isFinite(v) ? v : 0;
    }
    return out;
  }
  if (typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const n = Number(v ?? 0);
      out[k] = Number.isFinite(n) ? n : 0;
    }
  }
  return out;
}

function parseRedisActorHash(raw: unknown): ActorLifecycle[] {
  const out: ActorLifecycle[] = [];
  if (!raw) return out;
  const pushJson = (val: unknown) => {
    if (typeof val !== 'string') return;
    try {
      const parsed = JSON.parse(val) as ActorLifecycle;
      if (parsed?.actor_id) out.push(parsed);
    } catch {
      // ignore malformed entry
    }
  };
  if (Array.isArray(raw)) {
    for (let i = 1; i < raw.length; i += 2) pushJson(raw[i]);
    return out;
  }
  if (typeof raw === 'object') {
    for (const v of Object.values(raw as Record<string, unknown>)) pushJson(v);
  }
  return out;
}

function topSorted(mapObj: Record<string, number>, limit = 12): Array<{ key: string; count: number }> {
  return Object.entries(mapObj)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

async function rpipeline(commands: (string | number)[][]): Promise<unknown[] | null> {
  const cfg = redisConfig();
  if (!cfg || commands.length === 0) return null;
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${cfg.token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify(commands),
    cache: 'no-store'
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ result?: unknown }>;
  return Array.isArray(rows) ? rows.map((r) => r?.result ?? null) : null;
}

export async function recordTelemetryEvent(input: {
  kind: TelemetryEventKind;
  path?: string;
  referer?: string | null;
  ip?: string | null;
  ua?: string | null;
  tool?: string;
  mcpClient?: string;
  targetHint?: string;
  clientId?: string;
}): Promise<void> {
  try {
    if (isInternalSelfTraffic(input.ua) || isInternalSelfTraffic(input.mcpClient)) {
      return;
    }
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const ipClean = (input.ip ?? '').split(',')[0]?.trim() || '';
    const uaClean = (input.ua ?? '').slice(0, 160);
    const isRealNetwork = Boolean(ipClean && ipClean !== 'local' && ipClean !== '127.0.0.1' && ipClean !== '::1');
    const seed = input.clientId ? `cli:${input.clientId}` : `${ipClean}:${uaClean}`;
    const allHash =
      isRealNetwork || input.clientId
        ? crypto.createHash('sha256').update(`okship-uv-all:${seed}`).digest('hex').slice(0, 20)
        : '';
    const dayHash =
      isRealNetwork || input.clientId
        ? crypto.createHash('sha256').update(`okship-uv-day:${today}:${seed}`).digest('hex').slice(0, 20)
        : '';
    const cleanPath = sanitizeMetricPath(input.path);
    const refHost =
      input.kind === 'pageview' || input.kind === 'action' ? normalizeRefererHost(input.referer) : '';
    const cleanTool = input.tool?.trim().slice(0, 64) || '';
    const agentLabel = input.kind === 'mcp' ? classifyMcpAgentLabel(input.mcpClient, uaClean) : '';

    // Determine actor identity & lifecycle stage (skip passive badge image loads so third-party GitHub viewers don't pollute funnel)
    const trackLifecycle = Boolean(allHash && input.kind !== 'badge');
    const prefix = input.kind === 'cli' ? 'cli' : input.kind === 'mcp' || input.kind === 'markdown' ? 'agt' : 'usr';
    const actorId = allHash ? `${prefix}_${allHash.slice(0, 8)}` : '';
    const actorLabel =
      input.kind === 'mcp'
        ? agentLabel
        : input.kind === 'cli'
          ? classifyWebLabel(uaClean) || 'okship-cli'
          : classifyWebLabel(uaClean);
    const actorType: LifecycleActorType =
      input.kind === 'cli'
        ? 'cli_user'
        : isDirectoryOrHealthProbe(actorLabel, uaClean)
          ? 'directory_probe'
          : input.kind === 'mcp' || input.kind === 'markdown'
            ? 'ai_agent'
            : 'web_human';
    const stageInfo = computeEventStageAndStep({
      kind: input.kind,
      cleanPath,
      cleanTool,
      targetHint: input.targetHint
    });

    const recentEntry: McpRecentCall | null =
      input.kind === 'mcp'
        ? {
            ts: nowIso,
            agent_id: actorId || 'agt_local',
            client: agentLabel,
            ua: uaClean.slice(0, 96) || 'none',
            tool: stageInfo.stepLabel
          }
        : null;

    if (redisConfig()) {
      let existingActor: ActorLifecycle | null = null;
      if (trackLifecycle && actorId) {
        const rawExisting = await rcmd<string>('HGET', 'okship:lifecycle:actors', actorId);
        if (rawExisting) {
          try {
            existingActor = JSON.parse(rawExisting) as ActorLifecycle;
          } catch {
            existingActor = null;
          }
        }
      }
      const nextActor =
        trackLifecycle && actorId
          ? mergeActorEvent(existingActor, {
              actorId,
              actorType,
              label: actorLabel,
              source: refHost || (input.kind === 'cli' ? 'terminal-cli' : undefined),
              stage: stageInfo.stage,
              isRealAction: stageInfo.isRealAction,
              stepLabel: stageInfo.stepLabel,
              nowIso
            })
          : null;

      const cmds: (string | number)[][] = [
        ['HINCRBY', 'okship:metrics:totals', input.kind, 1],
        ['HINCRBY', `okship:metrics:daily:${today}`, input.kind, 1]
      ];
      if (allHash) {
        cmds.push(['PFADD', 'okship:metrics:uv:all', allHash]);
        cmds.push(['PFADD', `okship:metrics:uv:${today}`, dayHash]);
        if (input.kind === 'mcp') {
          cmds.push(['PFADD', 'okship:metrics:uv:mcp', allHash]);
        }
      }
      if (cleanPath) {
        cmds.push(['HINCRBY', 'okship:metrics:paths', cleanPath, 1]);
      }
      if (refHost) {
        cmds.push(['HINCRBY', 'okship:metrics:referers', refHost, 1]);
      }
      if (cleanTool) {
        cmds.push(['HINCRBY', 'okship:metrics:mcp_tools', cleanTool, 1]);
      }
      if (agentLabel) {
        cmds.push(['HINCRBY', 'okship:metrics:mcp_clients', agentLabel, 1]);
      }
      if (recentEntry) {
        cmds.push(['LPUSH', 'okship:metrics:mcp_recent', JSON.stringify(recentEntry)]);
        cmds.push(['LTRIM', 'okship:metrics:mcp_recent', 0, 24]);
      }
      if (nextActor) {
        cmds.push(['HSET', 'okship:lifecycle:actors', actorId, JSON.stringify(nextActor)]);
      }
      await rpipeline(cmds);
      return;
    }

    const m = memMetrics();
    m.totals[input.kind] = (m.totals[input.kind] ?? 0) + 1;
    const d = m.daily.get(today) ?? { pageview: 0, mcp: 0, audit: 0, badge: 0, cli: 0, markdown: 0, action: 0 };
    d[input.kind] = (d[input.kind] ?? 0) + 1;
    m.daily.set(today, d);
    if (allHash) {
      m.uvAll.add(allHash);
      const set = m.uvToday.get(today) ?? new Set<string>();
      set.add(dayHash);
      m.uvToday.set(today, set);
      if (input.kind === 'mcp') m.uvMcp.add(allHash);
    }
    if (cleanPath) m.paths.set(cleanPath, (m.paths.get(cleanPath) ?? 0) + 1);
    if (refHost) m.referers.set(refHost, (m.referers.get(refHost) ?? 0) + 1);
    if (cleanTool) m.mcpTools.set(cleanTool, (m.mcpTools.get(cleanTool) ?? 0) + 1);
    if (agentLabel) m.mcpClients.set(agentLabel, (m.mcpClients.get(agentLabel) ?? 0) + 1);
    if (recentEntry) {
      m.mcpRecent.unshift(recentEntry);
      m.mcpRecent = m.mcpRecent.slice(0, 25);
    }
    if (trackLifecycle && actorId) {
      const next = mergeActorEvent(m.actors.get(actorId) ?? null, {
        actorId,
        actorType,
        label: actorLabel,
        source: refHost || (input.kind === 'cli' ? 'terminal-cli' : undefined),
        stage: stageInfo.stage,
        isRealAction: stageInfo.isRealAction,
        stepLabel: stageInfo.stepLabel,
        nowIso
      });
      m.actors.set(actorId, next);
    }
  } catch {
    // Telemetry is strictly best-effort and never breaks user flows
  }
}

export async function getTelemetrySummary(): Promise<TelemetrySummary> {
  const today = new Date().toISOString().slice(0, 10);
  const emptyCounts = (): Record<TelemetryEventKind, number> => ({
    pageview: 0,
    mcp: 0,
    audit: 0,
    badge: 0,
    cli: 0,
    markdown: 0,
    action: 0
  });

  if (redisConfig()) {
    const res = await rpipeline([
      ['HGETALL', 'okship:metrics:totals'],
      ['HGETALL', `okship:metrics:daily:${today}`],
      ['PFCOUNT', 'okship:metrics:uv:all'],
      ['PFCOUNT', `okship:metrics:uv:${today}`],
      ['PFCOUNT', 'okship:metrics:uv:mcp'],
      ['HGETALL', 'okship:metrics:paths'],
      ['HGETALL', 'okship:metrics:referers'],
      ['HGETALL', 'okship:metrics:mcp_tools'],
      ['HLEN', 'okship:waitlist'],
      ['HLEN', 'okship:users_by_email'],
      ['HGETALL', 'okship:metrics:mcp_clients'],
      ['LRANGE', 'okship:metrics:mcp_recent', 0, 19],
      ['HGETALL', 'okship:lifecycle:actors']
    ]);
    if (res) {
      const totalsRaw = parseRedisHash(res[0]);
      const todayRaw = parseRedisHash(res[1]);
      const referersClean = Object.fromEntries(
        Object.entries(parseRedisHash(res[6])).filter(([k]) => !isInternalPreviewHost(k))
      );
      const recentRaw = Array.isArray(res[11]) ? res[11] : [];
      const mcpRecent: McpRecentCall[] = recentRaw
        .map((item) => {
          try {
            return typeof item === 'string' ? (JSON.parse(item) as McpRecentCall) : null;
          } catch {
            return null;
          }
        })
        .filter((x): x is McpRecentCall => x !== null);
      const actorsList = parseRedisActorHash(res[12]);
      const uvAllRaw = Number(res[2] ?? 0);
      const uvTodayRaw = Number(res[3] ?? 0);
      return {
        backend: 'upstash-redis',
        generated_at: new Date().toISOString(),
        unique_visitors_all: Math.max(uvAllRaw, uvTodayRaw),
        unique_visitors_today: uvTodayRaw,
        unique_mcp_agents: Number(res[4] ?? 0),
        waitlist_signups: Number(res[8] ?? 0),
        registered_users: Number(res[9] ?? 0),
        totals: { ...emptyCounts(), ...(totalsRaw as Partial<Record<TelemetryEventKind, number>>) },
        today_totals: { ...emptyCounts(), ...(todayRaw as Partial<Record<TelemetryEventKind, number>>) },
        top_paths: topSorted(parseRedisHash(res[5]), 15),
        top_referers: topSorted(referersClean, 15),
        mcp_tools: topSorted(parseRedisHash(res[7]), 10),
        mcp_clients: topSorted(parseRedisHash(res[10]), 15),
        mcp_recent: mcpRecent,
        lifecycle: summarizeLifecycle(actorsList, mcpRecent)
      };
    }
  }

  const m = memMetrics();
  const store = loadLocalStore();
  return {
    backend: 'local-file',
    generated_at: new Date().toISOString(),
    unique_visitors_all: m.uvAll.size,
    unique_visitors_today: m.uvToday.get(today)?.size ?? 0,
    unique_mcp_agents: m.uvMcp.size,
    waitlist_signups: store.waitlist.length,
    registered_users: store.users.length,
    totals: { ...m.totals },
    today_totals: { ...(m.daily.get(today) ?? emptyCounts()) },
    top_paths: topSorted(Object.fromEntries(m.paths), 15),
    top_referers: topSorted(Object.fromEntries(m.referers), 15),
    mcp_tools: topSorted(Object.fromEntries(m.mcpTools), 10),
    mcp_clients: topSorted(Object.fromEntries(m.mcpClients), 15),
    mcp_recent: [...m.mcpRecent],
    lifecycle: summarizeLifecycle([...m.actors.values()], m.mcpRecent)
  };
}

import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const devices = pgTable('devices', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id).notNull(),
  name: text('name').notNull(),
  tokenHash: text('token_hash').notNull(),
  scopes: jsonb('scopes').$type<string[]>().notNull(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).defaultNow().notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const gates = pgTable('gates', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  deviceId: text('device_id').references(() => devices.id),
  type: text('type').notNull(),
  provider: text('provider').notNull(),
  title: text('title').notNull(),
  reason: text('reason').notNull(),
  risk: text('risk').notNull(),
  status: text('status').notNull().default('pending'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  decidedBy: text('decided_by').references(() => users.id),
  decisionNote: text('decision_note'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const receipts = pgTable('receipts', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  gateId: text('gate_id').references(() => gates.id),
  deviceId: text('device_id').references(() => devices.id),
  eventType: text('event_type').notNull(),
  summary: text('summary').notNull(),
  amountUsd: numeric('amount_usd', { precision: 10, scale: 2 }).default('0.00').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const audits = pgTable('audits', {
  id: text('id').primaryKey(),
  url: text('url').notNull(),
  score: integer('score').notNull(),
  grade: text('grade').notNull(),
  result: jsonb('result').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const waitlist = pgTable('waitlist', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  useCase: text('use_case'),
  source: text('source').default('pricing'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

// Reserved for post-beta billing (kept empty in v1 free beta)
export const entitlements = pgTable('entitlements', {
  userId: text('user_id').primaryKey().references(() => users.id),
  plan: text('plan').notNull().default('free'),
  features: jsonb('features').$type<string[]>().notNull(),
  limits: jsonb('limits').$type<Record<string, number>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const mandates = pgTable('mandates', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id).notNull(),
  scopes: jsonb('scopes').$type<string[]>().notNull(),
  maxUsd: numeric('max_usd', { precision: 10, scale: 2 }).notNull(),
  spentUsd: numeric('spent_usd', { precision: 10, scale: 2 }).default('0.00').notNull(),
  period: text('period').notNull(),
  active: boolean('active').default(true).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id).notNull(),
  provider: text('provider').notNull(),
  externalId: text('external_id').unique(),
  amountUsd: numeric('amount_usd', { precision: 10, scale: 2 }).notNull(),
  status: text('status').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

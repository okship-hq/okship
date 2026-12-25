import { z } from 'zod';

export const PROTOCOL_VERSION = '1' as const;

export const EnvelopeStatusSchema = z.enum([
  'ok',
  'needs_human',
  'failed',
  'in_progress'
]);
export type EnvelopeStatus = z.infer<typeof EnvelopeStatusSchema>;

export const NextActionSchema = z.object({
  cmd: z.string().min(1),
  why: z.string().min(1),
  auto: z.boolean().default(true)
});
export type NextAction = z.infer<typeof NextActionSchema>;

export const GateTypeSchema = z.enum(['auth', 'confirm', 'input', 'payment']);
export type GateType = z.infer<typeof GateTypeSchema>;

export const GateRiskSchema = z.enum(['low', 'medium', 'high']);
export type GateRisk = z.infer<typeof GateRiskSchema>;

export const GateStatusSchema = z.enum([
  'pending',
  'approved',
  'denied',
  'expired'
]);
export type GateStatus = z.infer<typeof GateStatusSchema>;

export const GateSchema = z.object({
  id: z.string().min(1),
  type: GateTypeSchema,
  provider: z.string().min(1),
  title: z.string().min(1),
  reason: z.string().min(1),
  risk: GateRiskSchema,
  status: GateStatusSchema.default('pending'),
  url: z.string().url().optional(),
  cloud_url: z.string().url().optional(),
  user_code: z.string().optional(),
  expires_at: z.string().datetime(),
  wait_cmd: z.string().min(1),
  resume_cmd: z.string().min(1),
  agent_instruction: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()).optional()
});
export type Gate = z.infer<typeof GateSchema>;

export const MandateSchema = z.object({
  mandate_id: z.string().min(1),
  scopes: z.array(z.string().min(1)),
  max_usd: z.number().nonnegative(),
  period: z.enum(['day', 'week', 'month', 'once']),
  expires_at: z.string().datetime(),
  spent_usd: z.number().nonnegative().default(0),
  signed_by: z.string().min(1)
});
export type Mandate = z.infer<typeof MandateSchema>;

export const EntitlementSchema = z.object({
  plan: z.enum(['free', 'pro', 'team']).default('free'),
  features: z.array(z.string()),
  limits: z.object({
    daily_remote_audits: z.number().int().nonnegative(),
    cloud_devices: z.number().int().nonnegative(),
    receipt_retention_days: z.number().int().nonnegative()
  })
});
export type Entitlement = z.infer<typeof EntitlementSchema>;

export const ErrorPayloadSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1),
  message: z.string().min(1),
  fix: z.string().min(1),
  retryable: z.boolean(),
  retry_after_s: z.number().int().positive().optional(),
  provider_message: z.string().optional(),
  docs_url: z.string().url()
});
export type ErrorPayload = z.infer<typeof ErrorPayloadSchema>;

export const EnvelopeMetaSchema = z.object({
  duration_ms: z.number().nonnegative(),
  cli_version: z.string().min(1),
  dry_run: z.boolean()
});
export type EnvelopeMeta = z.infer<typeof EnvelopeMetaSchema>;

export const EnvelopeSchema = z.object({
  okship: z.literal(PROTOCOL_VERSION),
  status: EnvelopeStatusSchema,
  command: z.string().min(1),
  run_id: z.string().min(1),
  data: z.record(z.string(), z.unknown()).nullable(),
  gate: GateSchema.nullable(),
  next: z.array(NextActionSchema),
  warnings: z.array(z.string()),
  error: ErrorPayloadSchema.nullable(),
  meta: EnvelopeMetaSchema
});
export type Envelope = z.infer<typeof EnvelopeSchema>;

export const StepStateSchema = z.enum([
  'pending',
  'in_progress',
  'done',
  'failed',
  'skipped'
]);
export type StepState = z.infer<typeof StepStateSchema>;

export const StateGateRefSchema = z.object({
  id: z.string().min(1),
  type: GateTypeSchema,
  provider: z.string().min(1),
  status: GateStatusSchema,
  action: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  url: z.string().optional(),
  cloud_url: z.string().optional(),
  expires_at: z.string().datetime(),
  updated_at: z.string().datetime()
});
export type StateGateRef = z.infer<typeof StateGateRefSchema>;

export const ProjectStateSchema = z.object({
  okship: z.literal(PROTOCOL_VERSION),
  project: z.string().min(1),
  brand: z.string().min(1).optional(),
  template: z.string().default('next-saas'),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  steps: z.record(z.string(), StepStateSchema),
  resources: z.object({
    github_repo: z.string().nullable().default(null),
    vercel_project_id: z.string().nullable().default(null),
    vercel_url: z.string().nullable().default(null),
    domain: z.string().nullable().default(null),
    indexnow_key: z.string().nullable().default(null)
  }),
  gates: z.array(StateGateRefSchema).default([]),
  last_run_id: z.string().nullable().default(null),
  pending_resume: z
    .object({
      command: z.string(),
      args: z.record(z.string(), z.unknown()).default({})
    })
    .nullable()
    .default(null)
});
export type ProjectState = z.infer<typeof ProjectStateSchema>;

export const AuditCategorySchema = z.enum([
  'security',
  'seo',
  'ai_discovery',
  'social',
  'compliance',
  'performance'
]);
export type AuditCategory = z.infer<typeof AuditCategorySchema>;

export const AuditCheckSchema = z.object({
  id: z.string().min(1),
  category: AuditCategorySchema,
  title: z.string().min(1),
  weight: z.number().nonnegative(),
  earned: z.number().nonnegative(),
  pass: z.boolean(),
  evidence: z.string(),
  fix: z.string(),
  autofix_available: z.boolean().default(false)
});
export type AuditCheck = z.infer<typeof AuditCheckSchema>;

export const AuditResultSchema = z.object({
  url: z.string().url(),
  final_url: z.string().url(),
  checked_at: z.string().datetime(),
  score: z.number().min(0).max(100),
  grade: z.enum(['A', 'B', 'C', 'D', 'F']),
  category_scores: z.record(
    AuditCategorySchema,
    z.object({ earned: z.number(), possible: z.number() })
  ),
  checks: z.array(AuditCheckSchema),
  summary: z.string(),
  duration_ms: z.number().nonnegative()
});
export type AuditResult = z.infer<typeof AuditResultSchema>;

export const NdjsonEventSchema = z.object({
  event: z.enum([
    'run.start',
    'step.start',
    'step.progress',
    'step.done',
    'step.failed',
    'gate.opened',
    'gate.resolved',
    'run.done'
  ]),
  ts: z.string().datetime(),
  run_id: z.string().min(1),
  step: z.string().optional(),
  message: z.string().optional(),
  data: z.record(z.string(), z.unknown()).optional()
});
export type NdjsonEvent = z.infer<typeof NdjsonEventSchema>;

export const CommandSpecSchema = z.object({
  name: z.string(),
  summary: z.string(),
  mutates_remote: z.boolean(),
  possible_gates: z.array(GateTypeSchema),
  args: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      required: z.boolean()
    })
  ),
  flags: z.array(
    z.object({
      flag: z.string(),
      description: z.string()
    })
  )
});
export type CommandSpec = z.infer<typeof CommandSpecSchema>;

export const COMMAND_SPECS: readonly CommandSpec[] = [
  {
    name: 'init',
    summary: 'Scaffold a new audit-ready project (minimal, full saas, or ai-saas stack) with AGENTS.md, SKILL.md, llms.txt, legal stubs, and .okship/state.json.',
    mutates_remote: false,
    possible_gates: ['input'],
    args: [{ name: 'slug', description: 'Project directory slug (lowercase alphanumeric and hyphens).', required: true }],
    flags: [
      { flag: '--template <name>', description: 'Starter template name (default: next-saas).' },
      { flag: '--brand <name>', description: 'Human-readable brand name.' },
      { flag: '--domain <domain>', description: 'Intended production domain.' },
      { flag: '--stack <preset>', description: 'Preset stack: minimal | saas | ai-saas (default: minimal).' },
      { flag: '--theme <name>', description: 'UI theme: obsidian | alabaster | terminal (default: obsidian).' },
      { flag: '--provider <name>', description: 'Billing provider: stripe | lemonsqueezy | paddle | creem (default: stripe).' }
    ]
  },
  {
    name: 'add',
    summary: 'Add modular SaaS capabilities (ui, db, auth, billing, email, blog, credits, ai, admin) idempotently to the current project. Free during beta.',
    mutates_remote: false,
    possible_gates: ['input'],
    args: [{ name: 'module', description: 'Module name: ui | db | auth | billing | email | blog | credits | ai | admin.', required: true }],
    flags: [
      { flag: '--provider <name>', description: 'For billing: stripe | lemonsqueezy | paddle | creem (default: stripe).' },
      { flag: '--theme <name>', description: 'For ui: obsidian | alabaster | terminal (default: obsidian).' },
      { flag: '--force', description: 'Overwrite conflicting user files instead of creating .okship sidecar files.' }
    ]
  },
  {
    name: 'doctor',
    summary: 'Check Node/git versions, workspace hygiene, credential presence (never values), provider reachability, and live health.',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: [{ flag: '--url <url>', description: 'Optional deployed URL to health-check.' }]
  },
  {
    name: 'plan',
    summary: 'Preview every step, external resource mutation, required human gates, and estimated cost ($0 in beta).',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: 'connect',
    summary: 'Connect github, vercel, cloudflare, stripe, or neon via localhost ephemeral gate form. Stores secrets in OS keychain.',
    mutates_remote: false,
    possible_gates: ['auth'],
    args: [{ name: 'provider', description: 'Provider name: github | vercel | cloudflare | stripe | neon.', required: true }],
    flags: [{ flag: '--no-open', description: 'Do not automatically open the user browser.' }]
  },
  {
    name: 'deploy',
    summary: 'Idempotently create/reuse GitHub repo and Vercel project, sync env vars, deploy, and verify HTTPS + /api/health.',
    mutates_remote: true,
    possible_gates: ['auth', 'confirm'],
    args: [],
    flags: [
      { flag: '--prod', description: 'Deploy to production (triggers confirm gate on first prod deploy unless approved).' },
      { flag: '--skip-github', description: 'Skip creating/pushing a GitHub repository.' }
    ]
  },
  {
    name: 'domain add',
    summary: 'Attach a custom domain to Vercel and auto-configure DNS when possible, otherwise return exact A/CNAME instructions.',
    mutates_remote: true,
    possible_gates: ['auth', 'confirm', 'input'],
    args: [{ name: 'domain', description: 'Bare hostname such as app.example.com.', required: true }],
    flags: []
  },
  {
    name: 'audit',
    summary: 'Run deterministic zero-LLM checks across security, SEO, AI discoverability, social cards, compliance, and performance.',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: [
      { flag: '--url <url>', description: 'Public URL to audit (defaults to deployed Vercel/domain URL).' },
      { flag: '--min-score <n>', description: 'Fail with exit 12 if score is below n.' }
    ]
  },
  {
    name: 'launch',
    summary: 'Submit sitemap URLs to IndexNow and generate launch copy pack for X, Show HN, Reddit, and MCP/Skills directories.',
    mutates_remote: true,
    possible_gates: ['confirm'],
    args: [],
    flags: [{ flag: '--url <url>', description: 'Public base URL to submit.' }]
  },
  {
    name: 'gates',
    summary: 'List all local and cloud gates recorded for this project.',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: 'wait',
    summary: 'Block until a human resolves the specified gate (SSE/poll).',
    mutates_remote: false,
    possible_gates: ['auth', 'confirm', 'input'],
    args: [{ name: 'gate_id', description: 'Gate identifier returned in gate.id.', required: true }],
    flags: [{ flag: '--timeout <seconds>', description: 'Maximum wait time in seconds (default: 900).' }]
  },
  {
    name: 'resume',
    summary: 'Resume the interrupted command stored in .okship/state.json after gate approval.',
    mutates_remote: true,
    possible_gates: ['auth', 'confirm'],
    args: [],
    flags: []
  },
  {
    name: 'status',
    summary: 'Return current project state, resources, pending gates, and plan entitlement.',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: 'schema',
    summary: 'Self-describe commands, JSON Schemas, exit codes, and error registry.',
    mutates_remote: false,
    possible_gates: [],
    args: [{ name: 'command', description: 'Optional command name to inspect.', required: false }],
    flags: []
  },
  {
    name: 'explain',
    summary: 'Explain an error code or exit code with concrete fix instructions.',
    mutates_remote: false,
    possible_gates: [],
    args: [{ name: 'code', description: 'Error code (E_...) or numeric exit code.', required: true }],
    flags: []
  },
  {
    name: 'login',
    summary: 'Optional RFC 8628 device sign-in to okship.vyrakit.com for phone approvals and receipt logs.',
    mutates_remote: true,
    possible_gates: ['auth'],
    args: [],
    flags: [{ flag: '--cloud-url <url>', description: 'Override okship cloud base URL (default: https://okship.vyrakit.com).' }]
  },
  {
    name: 'db setup',
    summary: 'Provision a Neon Postgres project via API and write DATABASE_URL into .env.local without printing the connection string.',
    mutates_remote: true,
    possible_gates: ['auth'],
    args: [],
    flags: [
      { flag: '--name <name>', description: 'Neon project name (defaults to project slug).' },
      { flag: '--region <region>', description: 'Optional Neon region_id (e.g. aws-us-east-1).' }
    ]
  },
  {
    name: 'billing setup',
    summary: 'Create a Stripe Product + Price + Webhook endpoint via API and write STRIPE_* keys into .env.local without leaking secrets.',
    mutates_remote: true,
    possible_gates: ['auth'],
    args: [],
    flags: [
      { flag: '--name <name>', description: 'Product name (defaults to "<Brand> Pro").' },
      { flag: '--price-usd <n>', description: 'Price amount in USD (default: 19).' },
      { flag: '--interval <interval>', description: 'month | year | one_time (default: month).' },
      { flag: '--domain <domain>', description: 'Target production domain for webhook URL.' }
    ]
  },
  {
    name: 'billing simulate',
    summary: 'Sign and POST a realistic HMAC-SHA256 webhook event (Stripe, Lemon Squeezy, Paddle, or Creem) to test your local or staging webhook route.',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: [
      { flag: '--event <type>', description: 'checkout.session.completed | customer.subscription.deleted | invoice.paid | subscription_created | order_created' },
      { flag: '--url <url>', description: 'Webhook URL (default: http://127.0.0.1:3000/api/webhooks/billing).' },
      { flag: '--email <email>', description: 'Simulated customer email.' },
      { flag: '--user-id <id>', description: 'Optional user ID metadata.' },
      { flag: '--provider <name>', description: 'stripe | lemonsqueezy | paddle | creem (default: stripe).' }
    ]
  },
  {
    name: 'billing',
    summary: 'Return current plan, features, and limits (always free during beta).',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  },
  {
    name: 'mcp',
    summary: 'Run okship as a stdio Model Context Protocol (MCP) server.',
    mutates_remote: false,
    possible_gates: [],
    args: [],
    flags: []
  }
];

export const FREE_ENTITLEMENT: Entitlement = {
  plan: 'free',
  features: [
    'cli',
    'local_mcp',
    'local_gates',
    'remote_audit',
    'cloud_approvals_beta',
    'receipts_beta'
  ],
  limits: {
    daily_remote_audits: 20,
    cloud_devices: 5,
    receipt_retention_days: 30
  }
};

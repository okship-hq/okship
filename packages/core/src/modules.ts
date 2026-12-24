import fs from 'node:fs';
import path from 'node:path';
import { readState, writeState } from './state.js';

export type ModuleName = 'ui' | 'db' | 'auth' | 'billing' | 'email' | 'blog';
export type BillingProvider = 'stripe' | 'paddle' | 'creem';

export const AVAILABLE_MODULES: readonly ModuleName[] = [
  'ui',
  'db',
  'auth',
  'billing',
  'email',
  'blog'
];

export interface ModuleResult {
  module: ModuleName;
  provider?: string;
  files_written: string[];
  conflicts: string[];
  deps_added: Record<string, string>;
  dev_deps_added: Record<string, string>;
  env_keys_added: string[];
  warnings: string[];
  human_actions: string[];
}

function detectAppRoot(cwd: string): string {
  if (fs.existsSync(path.join(cwd, 'src', 'app'))) return 'src/app';
  if (fs.existsSync(path.join(cwd, 'app'))) return 'app';
  return 'src/app';
}

function detectSrcPrefix(cwd: string): string {
  if (fs.existsSync(path.join(cwd, 'src'))) return 'src';
  if (fs.existsSync(path.join(cwd, 'app'))) return '';
  return 'src';
}

function joinPosix(...parts: string[]): string {
  return parts.filter(Boolean).join('/');
}

function writeRelSafe(
  cwd: string,
  rel: string,
  content: string,
  written: string[],
  conflicts: string[],
  opts?: { force?: boolean; protectExisting?: boolean }
): void {
  const full = path.join(cwd, rel);
  if (opts?.protectExisting && !opts.force && fs.existsSync(full)) {
    const existing = fs.readFileSync(full, 'utf8');
    if (existing !== content) {
      const ext = path.extname(rel);
      const sidecar = rel.slice(0, -ext.length) + '.okship' + ext;
      const sidecarFull = path.join(cwd, sidecar);
      fs.mkdirSync(path.dirname(sidecarFull), { recursive: true });
      fs.writeFileSync(sidecarFull, content, 'utf8');
      conflicts.push(`${rel} already exists — wrote ${sidecar} instead (pass --force to overwrite)`);
      written.push(sidecar);
      return;
    }
    return;
  }
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  written.push(rel);
}

function mergePackageDeps(
  cwd: string,
  deps: Record<string, string>,
  devDeps: Record<string, string>
): { depsAdded: Record<string, string>; devDepsAdded: Record<string, string> } {
  const pkgPath = path.join(cwd, 'package.json');
  const depsAdded: Record<string, string> = {};
  const devDepsAdded: Record<string, string> = {};
  if (!fs.existsSync(pkgPath)) return { depsAdded, devDepsAdded };

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  pkg.dependencies = pkg.dependencies ?? {};
  pkg.devDependencies = pkg.devDependencies ?? {};

  for (const [k, v] of Object.entries(deps)) {
    if (!pkg.dependencies[k]) {
      pkg.dependencies[k] = v;
      depsAdded[k] = v;
    }
  }
  for (const [k, v] of Object.entries(devDeps)) {
    if (!pkg.devDependencies[k]) {
      pkg.devDependencies[k] = v;
      devDepsAdded[k] = v;
    }
  }
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  return { depsAdded, devDepsAdded };
}

function appendEnvExample(cwd: string, entries: Record<string, string>): { added: string[]; existingKeys: Set<string> } {
  const envPath = path.join(cwd, '.env.example');
  const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const existingKeys = new Set(
    existing
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => l.split('=')[0]!.trim())
  );
  const added: string[] = [];
  const lines: string[] = [];
  for (const [k, v] of Object.entries(entries)) {
    if (!existingKeys.has(k)) {
      lines.push(`${k}=${v}`);
      added.push(k);
    }
  }
  if (lines.length) {
    const prefix = existing.length && !existing.endsWith('\n') ? '\n' : '';
    fs.writeFileSync(envPath, `${existing}${prefix}${lines.join('\n')}\n`, 'utf8');
  }
  return { added, existingKeys };
}

function addRouteToSitemap(cwd: string, appRoot: string, routePath: string): void {
  const sitemapPath = path.join(cwd, appRoot, 'sitemap.ts');
  if (!fs.existsSync(sitemapPath)) return;
  const content = fs.readFileSync(sitemapPath, 'utf8');
  if (content.includes(routePath)) return;
  const marker = '];';
  const idx = content.lastIndexOf(marker);
  if (idx === -1) return;
  const entry = `,\n    { url: \`\${base}${routePath}\`, lastModified: now }`;
  const before = content.slice(0, idx).replace(/\s+$/, '');
  const updated = `${before}${entry}\n  ${content.slice(idx)}`;
  fs.writeFileSync(sitemapPath, updated, 'utf8');
}

export function installModule(
  cwd: string,
  moduleName: ModuleName,
  opts?: { provider?: string; dryRun?: boolean; force?: boolean }
): ModuleResult {
  const state = readState(cwd);
  const brand = state?.brand ?? state?.project ?? 'My App';
  const domain = state?.resources.domain ?? 'example.com';
  const appRoot = detectAppRoot(cwd);
  const srcPrefix = detectSrcPrefix(cwd);
  const hasDb = Boolean(
    state?.steps['add.db'] === 'done' || fs.existsSync(path.join(cwd, joinPosix(srcPrefix, 'db/index.ts')))
  );

  const written: string[] = [];
  const conflicts: string[] = [];
  const warnings: string[] = [];
  const deps: Record<string, string> = {};
  const devDeps: Record<string, string> = {};
  const envEntries: Record<string, string> = {};
  const humanActions: string[] = [];
  const sitemapAdditions: string[] = [];
  let provider: string | undefined;

  const files: { rel: string; content: string; protectExisting?: boolean }[] = [];

  switch (moduleName) {
    case 'ui': {
      files.push({
        rel: joinPosix(srcPrefix, 'components/LandingSections.tsx'),
        content: `import Link from 'next/link';

export function FeaturesGrid() {
  const items = [
    { title: 'Fast to ship', desc: 'Production-ready Next.js App Router foundation wired for speed.' },
    { title: 'AI-discoverable', desc: 'Includes llms.txt, JSON-LD, AI crawler rules, and Markdown negotiation.' },
    { title: 'Compliance ready', desc: 'Privacy, Terms, and Refund policies ready for payment provider review.' }
  ];
  return (
    <section className="mx-auto grid max-w-5xl gap-4 px-6 py-16 md:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
          <h3 className="text-base font-semibold text-white">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#98a1b0]">{item.desc}</p>
        </div>
      ))}
    </section>
  );
}

export function PricingSection() {
  const plans = [
    { name: 'Starter', price: '$0', desc: 'Try the core workflow free.', cta: 'Get Started', href: '/login' },
    { name: 'Pro', price: '$19/mo', desc: 'Unlimited usage and priority support.', cta: 'View Pricing', href: '/pricing' }
  ];
  return (
    <section id="pricing" className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-semibold text-white">Simple pricing</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {plans.map((p) => (
          <div key={p.name} className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <div className="text-sm text-[#98a1b0]">{p.name}</div>
            <div className="mt-2 text-3xl font-semibold text-white">{p.price}</div>
            <p className="mt-2 text-sm text-[#98a1b0]">{p.desc}</p>
            <Link
              href={p.href}
              className="mt-6 inline-block rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16]"
            >
              {p.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FaqSection() {
  const faqs = [
    { q: 'Can I cancel anytime?', a: 'Yes, cancel in one click from your billing portal.' },
    { q: 'How do I get support?', a: 'Email support@${domain} and we respond within 24 hours.' }
  ];
  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h2 className="text-center text-2xl font-semibold text-white">FAQ</h2>
      <div className="mt-6 space-y-3">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-xl border border-[#232832] bg-[#111419] p-5">
            <h3 className="text-sm font-semibold text-white">{f.q}</h3>
            <p className="mt-1.5 text-sm text-[#98a1b0]">{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'pricing/page.tsx'),
        content: `import Link from 'next/link';
import { PricingSection, FaqSection } from '@/components/LandingSections';

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
      <header className="border-b border-[#232832]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="font-mono text-sm font-semibold">${brand}</Link>
          <Link href="/login" className="text-xs text-[#98a1b0] hover:text-white">Sign In</Link>
        </div>
      </header>
      <PricingSection />
      <FaqSection />
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'page.tsx'),
        protectExisting: true,
        content: `import Link from 'next/link';
import { FaqSection, FeaturesGrid, PricingSection } from '@/components/LandingSections';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
      <header className="border-b border-[#232832]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <span className="font-mono text-sm font-semibold">${brand}</span>
          <div className="flex items-center gap-4 text-xs text-[#98a1b0]">
            <Link href="/pricing" className="hover:text-white">Pricing</Link>
            <Link href="/blog" className="hover:text-white">Blog</Link>
            <Link href="/login" className="rounded-lg bg-[#10b981] px-3 py-1.5 font-semibold text-[#052e16]">
              Sign In
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-4xl px-6 pb-12 pt-24 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">${brand}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-[#98a1b0]">
            Ship faster with an AI-discoverable, compliance-ready SaaS built on Next.js.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/login" className="rounded-xl bg-[#10b981] px-6 py-3 text-sm font-semibold text-[#052e16]">
              Get Started
            </Link>
            <Link href="/llms.txt" className="rounded-xl border border-[#232832] px-6 py-3 text-sm text-[#d4d4d8]">
              llms.txt
            </Link>
          </div>
        </section>
        <FeaturesGrid />
        <PricingSection />
        <FaqSection />
      </main>
      <footer className="border-t border-[#1d222c] py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#667085]">
          <span>${brand}</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/refund" className="hover:text-white">Refund</Link>
            <a href="mailto:support@${domain}" className="hover:text-white">support@${domain}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
`
      });
      sitemapAdditions.push('/pricing');
      break;
    }

    case 'db': {
      deps['drizzle-orm'] = '^0.45.2';
      deps['@neondatabase/serverless'] = '^1.0.0';
      devDeps['drizzle-kit'] = '^0.31.0';
      envEntries['DATABASE_URL'] = 'postgresql://user:password@host/dbname?sslmode=require';
      files.push({
        rel: 'drizzle.config.ts',
        content: `import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './${joinPosix(srcPrefix, 'db/schema.ts')}',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? ''
  }
});
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'db/schema.ts'),
        protectExisting: true,
        content: `import { pgTable, text, timestamp, jsonb, numeric } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id).notNull(),
  provider: text('provider').notNull(),
  externalCustomerId: text('external_customer_id'),
  externalSubscriptionId: text('external_subscription_id').unique(),
  plan: text('plan').notNull().default('free'),
  status: text('status').notNull().default('active'),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  provider: text('provider').notNull(),
  externalId: text('external_id').unique(),
  amountUsd: numeric('amount_usd', { precision: 10, scale: 2 }).notNull(),
  status: text('status').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'db/index.ts'),
        content: `import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured.');
  return drizzle(neon(url), { schema });
}
`
      });
      humanActions.push('Create a Neon Postgres database (free tier) and set DATABASE_URL in .env.local.');
      humanActions.push('Run: npx drizzle-kit push');
      break;
    }

    case 'auth': {
      deps['better-auth'] = '^1.3.0';
      envEntries['BETTER_AUTH_SECRET'] = 'replace-with-32-byte-random-hex';
      envEntries['BETTER_AUTH_URL'] = `https://${domain}`;
      envEntries['GITHUB_CLIENT_ID'] = '';
      envEntries['GITHUB_CLIENT_SECRET'] = '';
      envEntries['GOOGLE_CLIENT_ID'] = '';
      envEntries['GOOGLE_CLIENT_SECRET'] = '';

      const authDbBlock = hasDb
        ? `import { drizzleAdapter } from 'better-auth/adapters/drizzle';\nimport { getDb } from '@/db';\nimport * as schema from '@/db/schema';\n`
        : '';
      const dbOption = hasDb
        ? `    database: process.env.DATABASE_URL ? drizzleAdapter(getDb(), { provider: 'pg', schema }) : undefined,\n`
        : '';

      files.push({
        rel: joinPosix(srcPrefix, 'lib/auth.ts'),
        content: `import crypto from 'node:crypto';
import { betterAuth } from 'better-auth';
${authDbBlock}
const fallbackSecret = crypto.createHash('sha256').update(process.cwd() + ':dev-auth').digest('hex');

export function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET || fallbackSecret,
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
${dbOption}    emailAndPassword: { enabled: true },
    socialProviders: {
      ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        ? {
            github: {
              clientId: process.env.GITHUB_CLIENT_ID,
              clientSecret: process.env.GITHUB_CLIENT_SECRET
            }
          }
        : {}),
      ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET
            }
          }
        : {})
    }
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;
export function getAuth() {
  if (!_auth) _auth = createAuth();
  return _auth;
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'api/auth/[...all]/route.ts'),
        content: `import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return toNextJsHandler(getAuth()).GET(req);
}

export async function POST(req: Request) {
  return toNextJsHandler(getAuth()).POST(req);
}
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'components/SocialSignInButtons.tsx'),
        content: `'use client';

import { useState } from 'react';

export function SocialSignInButtons({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async (provider: 'github' | 'google') => {
    setBusy(provider);
    setError(null);
    try {
      const res = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider, callbackURL })
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.message ?? data.error ?? \`\${provider} OAuth is not configured yet.\`);
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => start('github')}
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white hover:border-[#10b981] disabled:opacity-60"
      >
        {busy === 'github' ? 'Redirecting…' : 'Continue with GitHub'}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => start('google')}
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white hover:border-[#10b981] disabled:opacity-60"
      >
        {busy === 'google' ? 'Redirecting…' : 'Continue with Google'}
      </button>
      {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'login/page.tsx'),
        content: `import Link from 'next/link';
import { SocialSignInButtons } from '@/components/SocialSignInButtons';

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
        <h1 className="text-xl font-semibold text-white">Sign in to ${brand}</h1>
        <p className="mt-1 mb-6 text-sm text-[#98a1b0]">
          Configure GitHub/Google OAuth credentials in <code className="font-mono text-white">.env.local</code>.
        </p>
        <SocialSignInButtons />
        <Link href="/" className="mt-6 block text-center text-xs text-[#667085] hover:text-white">
          ← Back home
        </Link>
      </div>
    </main>
  );
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'dashboard/page.tsx'),
        content: `import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/login');
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
      <p className="mt-2 text-sm text-[#98a1b0]">Signed in as {session.user.email}</p>
    </main>
  );
}
`
      });
      if (!hasDb) {
        warnings.push('db module not detected — run `okship add db --json` to persist users and sessions in Postgres.');
      }
      humanActions.push(`Set OAuth callback URLs to https://${domain}/api/auth/callback/github and /google.`);
      humanActions.push('Generate BETTER_AUTH_SECRET (openssl rand -hex 32) and store in .env.local / Vercel.');
      break;
    }

    case 'billing': {
      provider = (opts?.provider ?? 'stripe').toLowerCase();
      if (!['stripe', 'paddle', 'creem'].includes(provider)) {
        throw new Error(`Unsupported billing provider "${provider}". Use stripe, paddle, or creem.`);
      }
      if (provider === 'stripe') {
        deps['stripe'] = '^18.0.0';
        envEntries['STRIPE_SECRET_KEY'] = '';
        envEntries['STRIPE_WEBHOOK_SECRET'] = '';
        envEntries['STRIPE_PRICE_ID'] = '';
      } else if (provider === 'paddle') {
        envEntries['PADDLE_API_KEY'] = '';
        envEntries['PADDLE_WEBHOOK_SECRET'] = '';
        envEntries['PADDLE_PRICE_ID'] = '';
      } else {
        envEntries['CREEM_API_KEY'] = '';
        envEntries['CREEM_WEBHOOK_SECRET'] = '';
        envEntries['CREEM_PRODUCT_ID'] = '';
      }
      files.push({
        rel: joinPosix(srcPrefix, 'lib/billing.ts'),
        content: `import crypto from 'node:crypto';

export type BillingProvider = 'stripe' | 'paddle' | 'creem';

export const ACTIVE_BILLING_PROVIDER: BillingProvider = '${provider}';

export interface CheckoutInput {
  priceId?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
}

export async function createCheckoutUrl(input: CheckoutInput): Promise<{ url: string; provider: BillingProvider }> {
  if (ACTIVE_BILLING_PROVIDER === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const body = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': input.priceId ?? process.env.STRIPE_PRICE_ID ?? '',
      'line_items[0][quantity]': '1',
      success_url: input.successUrl,
      cancel_url: input.cancelUrl
    });
    if (input.customerEmail) body.set('customer_email', input.customerEmail);
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(\`Stripe checkout failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { url: string };
    return { url: data.url, provider: 'stripe' };
  }

  if (ACTIVE_BILLING_PROVIDER === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(\`\${base}/transactions\`, {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/json' },
      body: JSON.stringify({
        items: [{ price_id: input.priceId ?? process.env.PADDLE_PRICE_ID ?? '', quantity: 1 }],
        checkout: { url: input.successUrl }
      })
    });
    if (!res.ok) throw new Error(\`Paddle transaction failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { data?: { checkout?: { url?: string } } };
    if (!data.data?.checkout?.url) throw new Error('Paddle response missing checkout URL.');
    return { url: data.data.checkout.url, provider: 'paddle' };
  }

  const key = process.env.CREEM_API_KEY;
  if (!key) throw new Error('CREEM_API_KEY is not configured.');
  const res = await fetch('https://api.creem.io/v1/checkouts', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      product_id: input.priceId ?? process.env.CREEM_PRODUCT_ID ?? '',
      success_url: input.successUrl,
      customer: input.customerEmail ? { email: input.customerEmail } : undefined
    })
  });
  if (!res.ok) throw new Error(\`Creem checkout failed: HTTP \${res.status}\`);
  const data = (await res.json()) as { checkout_url?: string };
  if (!data.checkout_url) throw new Error('Creem response missing checkout_url.');
  return { url: data.checkout_url, provider: 'creem' };
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function verifyWebhookSignature(opts: {
  rawBody: string;
  headers: Headers;
  provider?: BillingProvider;
}): { valid: boolean; reason?: string } {
  const active = opts.provider ?? ACTIVE_BILLING_PROVIDER;
  const nowSec = Math.floor(Date.now() / 1000);

  if (active === 'stripe') {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'STRIPE_WEBHOOK_SECRET not configured' };
    const header = opts.headers.get('stripe-signature') ?? '';
    const parts = Object.fromEntries(header.split(',').map((p) => p.split('=').map((s) => s.trim())));
    if (!parts.t || !parts.v1) return { valid: false, reason: 'Malformed stripe-signature header' };
    if (Math.abs(nowSec - Number(parts.t)) > 300) return { valid: false, reason: 'Stale webhook timestamp' };
    const expected = crypto.createHmac('sha256', secret).update(\`\${parts.t}.\${opts.rawBody}\`).digest('hex');
    return safeEqualHex(parts.v1, expected) ? { valid: true } : { valid: false, reason: 'Invalid Stripe signature' };
  }

  if (active === 'paddle') {
    const secret = process.env.PADDLE_WEBHOOK_SECRET;
    if (!secret) return { valid: false, reason: 'PADDLE_WEBHOOK_SECRET not configured' };
    const header = opts.headers.get('paddle-signature') ?? '';
    const parts = Object.fromEntries(header.split(';').map((p) => p.split('=').map((s) => s.trim())));
    if (!parts.ts || !parts.h1) return { valid: false, reason: 'Malformed paddle-signature header' };
    if (Math.abs(nowSec - Number(parts.ts)) > 300) return { valid: false, reason: 'Stale webhook timestamp' };
    const expected = crypto.createHmac('sha256', secret).update(\`\${parts.ts}:\${opts.rawBody}\`).digest('hex');
    return safeEqualHex(parts.h1, expected) ? { valid: true } : { valid: false, reason: 'Invalid Paddle signature' };
  }

  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret) return { valid: false, reason: 'CREEM_WEBHOOK_SECRET not configured' };
  const sig = opts.headers.get('creem-signature') ?? '';
  if (!sig) return { valid: false, reason: 'Missing creem-signature header' };
  const expected = crypto.createHmac('sha256', secret).update(opts.rawBody).digest('hex');
  return safeEqualHex(sig, expected) ? { valid: true } : { valid: false, reason: 'Invalid Creem signature' };
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'api/billing/checkout/route.ts'),
        content: `import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutUrl } from '@/lib/billing';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string; priceId?: string };
    const origin = req.nextUrl.origin;
    const result = await createCheckoutUrl({
      customerEmail: body.email,
      priceId: body.priceId,
      successUrl: \`\${origin}/dashboard?billing=success\`,
      cancelUrl: \`\${origin}/pricing?billing=cancelled\`
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'api/webhooks/billing/route.ts'),
        content: `import { NextRequest, NextResponse } from 'next/server';
import { ACTIVE_BILLING_PROVIDER, verifyWebhookSignature } from '@/lib/billing';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const check = verifyWebhookSignature({
    rawBody,
    headers: req.headers,
    provider: ACTIVE_BILLING_PROVIDER
  });
  if (!check.valid) {
    const status = check.reason?.includes('not configured') ? 503 : 401;
    return NextResponse.json({ error: check.reason ?? 'Unauthorized' }, { status });
  }

  try {
    JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  return NextResponse.json({ received: true, provider: ACTIVE_BILLING_PROVIDER });
}
`
      });
      humanActions.push(`Complete ${provider} merchant onboarding/KYC and add API + webhook keys in .env.local / Vercel.`);
      humanActions.push(`Register webhook URL: https://${domain}/api/webhooks/billing`);
      break;
    }

    case 'email': {
      deps['resend'] = '^4.5.0';
      envEntries['RESEND_API_KEY'] = '';
      envEntries['EMAIL_FROM'] = `${brand} <hello@${domain}>`;
      files.push({
        rel: joinPosix(srcPrefix, 'lib/email.ts'),
        content: `export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured.');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: \`Bearer \${apiKey}\`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? '${brand} <hello@${domain}>',
      to: [opts.to],
      subject: opts.subject,
      html: opts.html
    })
  });
  if (!res.ok) throw new Error(\`Resend failed: HTTP \${res.status}\`);
  return (await res.json()) as { id: string };
}
`
      });
      humanActions.push(`Verify sending domain ${domain} in Resend and set RESEND_API_KEY.`);
      break;
    }

    case 'blog': {
      const slug = `introducing-${state?.project ?? 'app'}`;
      files.push({
        rel: joinPosix(srcPrefix, 'lib/posts.ts'),
        content: `export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  content: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: '${slug}',
    title: 'Introducing ${brand}',
    description: 'Why we built ${brand} to be fast, reliable, and AI-discoverable from day one.',
    publishedAt: '${new Date().toISOString().slice(0, 10)}',
    content: '${brand} is now live with full SEO, llms.txt, structured JSON-LD, and compliance pages out of the box.'
  }
];
`
      });
      files.push({
        rel: joinPosix(appRoot, 'blog/page.tsx'),
        content: `import Link from 'next/link';
import { BLOG_POSTS } from '@/lib/posts';

export default function BlogIndexPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold text-white">Blog</h1>
      <div className="mt-8 space-y-4">
        {BLOG_POSTS.map((p) => (
          <Link
            key={p.slug}
            href={\`/blog/\${p.slug}\`}
            className="block rounded-xl border border-[#232832] bg-[#111419] p-5 hover:border-[#10b981]/50"
          >
            <div className="text-xs text-[#667085]">{p.publishedAt}</div>
            <h2 className="mt-1 text-lg font-medium text-white">{p.title}</h2>
            <p className="mt-1 text-sm text-[#98a1b0]">{p.description}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'blog/[slug]/page.tsx'),
        content: `import { notFound } from 'next/navigation';
import { BLOG_POSTS } from '@/lib/posts';

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export default async function BlogPostPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    datePublished: post.publishedAt,
    description: post.description
  };
  return (
    <article className="mx-auto max-w-3xl px-6 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="text-xs text-[#667085]">{post.publishedAt}</div>
      <h1 className="mt-2 text-3xl font-semibold text-white">{post.title}</h1>
      <p className="mt-6 text-base leading-relaxed text-[#d4d4d8]">{post.content}</p>
    </article>
  );
}
`
      });
      sitemapAdditions.push('/blog', `/blog/${slug}`);
      break;
    }
  }

  let depsAdded: Record<string, string> = {};
  let devDepsAdded: Record<string, string> = {};
  let envKeysAdded: string[] = [];

  if (!opts?.dryRun) {
    for (const f of files) {
      writeRelSafe(cwd, f.rel, f.content, written, conflicts, {
        force: opts?.force,
        protectExisting: f.protectExisting
      });
    }
    const merged = mergePackageDeps(cwd, deps, devDeps);
    depsAdded = merged.depsAdded;
    devDepsAdded = merged.devDepsAdded;

    const envRes = appendEnvExample(cwd, envEntries);
    envKeysAdded = envRes.added;

    if (moduleName === 'billing' && provider) {
      const otherPrefixes = ['stripe', 'paddle', 'creem']
        .filter((p) => p !== provider)
        .filter((p) =>
          Array.from(envRes.existingKeys).some((k) => k.startsWith(`${p.toUpperCase()}_`))
        );
      if (otherPrefixes.length > 0) {
        warnings.push(
          `Switched active billing provider to "${provider}", but previous env keys (${otherPrefixes.join(', ')}) remain in .env.example (remove unused keys if switching permanently).`
        );
      }
    }

    for (const r of sitemapAdditions) {
      addRouteToSitemap(cwd, appRoot, r);
    }

    if (state) {
      state.steps[`add.${moduleName}`] = 'done';
      writeState(cwd, state);
    }
  } else {
    written.push(...files.map((f) => f.rel));
    depsAdded = deps;
    devDepsAdded = devDeps;
    envKeysAdded = Object.keys(envEntries);
  }

  return {
    module: moduleName,
    provider,
    files_written: written,
    conflicts,
    deps_added: depsAdded,
    dev_deps_added: devDepsAdded,
    env_keys_added: envKeysAdded,
    warnings,
    human_actions: humanActions
  };
}

export function applyAuditAutofix(cwd: string): string[] {
  const state = readState(cwd);
  const pkgPath = path.join(cwd, 'package.json');
  let inferredName = 'My App';
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { name?: string };
      if (pkg.name) inferredName = pkg.name;
    } catch {
      // ignore
    }
  }
  const brand = state?.brand ?? state?.project ?? inferredName;
  const domain = state?.resources.domain ?? 'example.com';
  const appRoot = detectAppRoot(cwd);
  const srcPrefix = detectSrcPrefix(cwd);
  const fixed: string[] = [];

  const ensure = (rel: string, content: string) => {
    const full = path.join(cwd, rel);
    if (!fs.existsSync(full)) {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf8');
      fixed.push(rel);
    }
  };

  ensure(
    'public/robots.txt',
    `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: https://${domain}/sitemap.xml\n`
  );
  ensure(
    'public/llms.txt',
    `# ${brand}\n\n> ${brand} is an AI-discoverable web application.\n\n## Key Pages\n- [Home](https://${domain}/)\n- [Privacy](https://${domain}/privacy)\n- [Terms](https://${domain}/terms)\n- [Refund](https://${domain}/refund)\n`
  );
  ensure(
    joinPosix(appRoot, 'privacy/page.tsx'),
    `export default function PrivacyPage() {\n  return <main className="mx-auto max-w-3xl px-6 py-16"><h1>Privacy Policy</h1><p>Contact: <a href="mailto:support@${domain}">support@${domain}</a></p></main>;\n}\n`
  );
  ensure(
    joinPosix(appRoot, 'terms/page.tsx'),
    `export default function TermsPage() {\n  return <main className="mx-auto max-w-3xl px-6 py-16"><h1>Terms of Service</h1><p>Contact: <a href="mailto:support@${domain}">support@${domain}</a></p></main>;\n}\n`
  );
  ensure(
    joinPosix(appRoot, 'refund/page.tsx'),
    `export default function RefundPage() {\n  return <main className="mx-auto max-w-3xl px-6 py-16"><h1>Refund Policy</h1><p>Contact: <a href="mailto:support@${domain}">support@${domain}</a></p></main>;\n}\n`
  );
  ensure(
    joinPosix(srcPrefix, 'proxy.ts'),
    `import { NextResponse, type NextRequest } from 'next/server';\n\nexport function proxy(req: NextRequest) {\n  if ((req.headers.get('accept') ?? '').includes('text/markdown') && req.nextUrl.pathname === '/') {\n    const url = req.nextUrl.clone();\n    url.pathname = '/llms.txt';\n    return NextResponse.rewrite(url);\n  }\n  return NextResponse.next();\n}\n\nexport const config = { matcher: ['/'] };\n`
  );
  return fixed;
}

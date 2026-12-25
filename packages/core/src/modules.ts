import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { readState, writeState } from './state.js';

export type ModuleName = 'ui' | 'db' | 'auth' | 'billing' | 'email' | 'blog';
export type BillingProvider = 'stripe' | 'paddle' | 'creem';
export type UiTheme = 'obsidian' | 'alabaster';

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
  theme?: UiTheme;
  files_written: string[];
  conflicts: string[];
  deps_added: Record<string, string>;
  dev_deps_added: Record<string, string>;
  env_keys_added: string[];
  env_local_keys_initialized?: string[];
  warnings: string[];
  human_actions: string[];
}

export function upsertEnvLocal(
  cwd: string,
  entries: Record<string, string>,
  opts?: { overwrite?: boolean }
): string[] {
  const envPath = path.join(cwd, '.env.local');
  const existingLines = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    : [];
  const lineIndexByKey = new Map<string, number>();
  const existingValByKey = new Map<string, string>();
  existingLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) return;
    const eq = trimmed.indexOf('=');
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (k) {
      lineIndexByKey.set(k, idx);
      existingValByKey.set(k, v);
    }
  });

  const writtenKeys: string[] = [];
  const nextLines = [...existingLines];
  while (nextLines.length > 0 && nextLines[nextLines.length - 1] === '') {
    nextLines.pop();
  }

  for (const [k, v] of Object.entries(entries)) {
    const hasIdx = lineIndexByKey.has(k);
    const existingVal = existingValByKey.get(k) ?? '';
    if (hasIdx && existingVal.length > 0 && !opts?.overwrite) {
      continue;
    }
    const line = `${k}=${v}`;
    if (hasIdx) {
      nextLines[lineIndexByKey.get(k)!] = line;
    } else {
      nextLines.push(line);
    }
    writtenKeys.push(k);
  }

  if (writtenKeys.length > 0) {
    fs.mkdirSync(cwd, { recursive: true });
    fs.writeFileSync(envPath, nextLines.join('\n') + '\n', { encoding: 'utf8', mode: 0o600 });
    try {
      fs.chmodSync(envPath, 0o600);
    } catch {
      // ignore on platforms without chmod
    }
  }
  return writtenKeys;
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
  opts?: { provider?: string; dryRun?: boolean; force?: boolean; theme?: string }
): ModuleResult {
  const state = readState(cwd);
  const brand = state?.brand ?? state?.project ?? 'My App';
  const domain = state?.resources.domain ?? 'example.com';
  const appRoot = detectAppRoot(cwd);
  const srcPrefix = detectSrcPrefix(cwd);
  const hasDb = Boolean(
    state?.steps['add.db'] === 'done' || fs.existsSync(path.join(cwd, joinPosix(srcPrefix, 'db/index.ts')))
  );
  const hasAuth = Boolean(
    state?.steps['add.auth'] === 'done' || fs.existsSync(path.join(cwd, joinPosix(srcPrefix, 'lib/auth.ts')))
  );
  const hasBilling = Boolean(
    state?.steps['add.billing'] === 'done' || fs.existsSync(path.join(cwd, joinPosix(srcPrefix, 'lib/billing.ts')))
  );
  const resolvedTheme: UiTheme =
    opts?.theme && opts.theme.toLowerCase() === 'alabaster' ? 'alabaster' : 'obsidian';

  const written: string[] = [];
  const conflicts: string[] = [];
  const warnings: string[] = [];
  const deps: Record<string, string> = {};
  const devDeps: Record<string, string> = {};
  const envEntries: Record<string, string> = {};
  const envLocalDefaults: Record<string, string> = {};
  const humanActions: string[] = [];
  const sitemapAdditions: string[] = [];
  let provider: string | undefined;
  let theme: UiTheme | undefined;

  const files: { rel: string; content: string; protectExisting?: boolean }[] = [];

  switch (moduleName) {
    case 'ui': {
      files.push({
        rel: joinPosix(srcPrefix, 'components/CheckoutButton.tsx'),
        content: `'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function CheckoutButton({
  label = 'Upgrade to Pro',
  priceId,
  className
}: {
  label?: string;
  priceId?: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ priceId })
      });
      if (res.status === 401) {
        router.push('/login?next=/pricing');
        return;
      }
      if (res.status === 404) {
        router.push('/login');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Billing checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className={
          className ??
          'mt-6 inline-block rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60'
        }
      >
        {busy ? 'Redirecting…' : label}
      </button>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'components/LeadCaptureForm.tsx'),
        content: `'use client';

import { useState, type FormEvent } from 'react';

export function LeadCaptureForm({ source = 'landing' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('busy');
    setMessage('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source })
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus('err');
        setMessage(data.error ?? 'Could not save your email.');
        return;
      }
      setStatus('ok');
      setMessage(data.message ?? 'You are on the list.');
      setEmail('');
    } catch (err) {
      setStatus('err');
      setMessage((err as Error).message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@company.com"
        className="flex-1 rounded-xl border border-[#232832] bg-[#111419] px-4 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
      />
      <button
        type="submit"
        disabled={status === 'busy'}
        className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
      >
        {status === 'busy' ? 'Joining…' : 'Join Early Access'}
      </button>
      {message && (
        <p className={\`w-full text-xs sm:col-span-2 \${status === 'err' ? 'text-[#fca5a5]' : 'text-[#6ee7b7]'}\`}>
          {message}
        </p>
      )}
    </form>
  );
}
`
      });
      const leadsDbImport = hasDb
        ? `import crypto from 'node:crypto';\nimport { getDb, isDbConfigured } from '@/db';\nimport { leads } from '@/db/schema';\n`
        : '';
      const leadsDbSave = hasDb
        ? `  if (isDbConfigured()) {\n    await getDb()\n      .insert(leads)\n      .values({ id: \`lead_\${crypto.randomBytes(8).toString('hex')}\`, email, source })\n      .onConflictDoNothing({ target: leads.email });\n    return NextResponse.json({ ok: true, persisted: true, message: 'Saved! We will be in touch soon.' });\n  }\n`
        : '';
      files.push({
        rel: joinPosix(appRoot, 'api/leads/route.ts'),
        content: `import { NextRequest, NextResponse } from 'next/server';
${leadsDbImport}
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; source?: string };
  const email = (body.email ?? '').trim().toLowerCase();
  const source = (body.source ?? 'landing').slice(0, 64);
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
${leadsDbSave}  return NextResponse.json({
    ok: true,
    persisted: false,
    message: 'Captured (connect DATABASE_URL to persist leads in Postgres).'
  });
}
`
      });
      theme = resolvedTheme;
      const isLight = theme === 'alabaster';
      const t = isLight
        ? {
            page: 'min-h-screen bg-[#fafafa] text-[#0f172a]',
            header: 'border-b border-[#e2e8f0] bg-white/80 backdrop-blur',
            footer: 'border-t border-[#e2e8f0] bg-white',
            card: 'rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm',
            cardHi: 'rounded-2xl border-2 border-[#059669] bg-white p-6 shadow-md',
            heading: 'text-[#0f172a]',
            muted: 'text-[#475569]',
            subtle: 'text-[#64748b]',
            accentBtn: 'rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60',
            ghostBtn: 'rounded-xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0f172a] hover:border-[#059669]',
            pill: 'rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-medium text-[#047857]',
            surface: 'rounded-2xl border border-[#e2e8f0] bg-white p-8 shadow-sm',
            toggleWrap: 'inline-flex rounded-xl border border-[#e2e8f0] bg-white p-1 text-xs shadow-sm',
            toggleOn: 'rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white',
            toggleOff: 'rounded-lg px-3 py-1.5 text-[#475569] hover:text-[#0f172a]'
          }
        : {
            page: 'min-h-screen bg-[#0b0d10] text-[#f4f4f5]',
            header: 'border-b border-[#232832] bg-[#0b0d10]/85 backdrop-blur',
            footer: 'border-t border-[#1d222c] bg-[#0b0d10]',
            card: 'rounded-2xl border border-[#232832] bg-[#111419] p-6',
            cardHi: 'rounded-2xl border border-[#10b981]/50 bg-[#111419] p-6',
            heading: 'text-white',
            muted: 'text-[#98a1b0]',
            subtle: 'text-[#667085]',
            accentBtn: 'rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60',
            ghostBtn: 'rounded-xl border border-[#232832] px-5 py-2.5 text-sm font-semibold text-white hover:border-[#10b981]',
            pill: 'rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]',
            surface: 'rounded-2xl border border-[#232832] bg-[#111419] p-8',
            toggleWrap: 'inline-flex rounded-xl border border-[#232832] bg-[#111419] p-1 text-xs',
            toggleOn: 'rounded-lg bg-[#10b981] px-3 py-1.5 font-semibold text-[#052e16]',
            toggleOff: 'rounded-lg px-3 py-1.5 text-[#98a1b0] hover:text-white'
          };
      files.push({
        rel: joinPosix(srcPrefix, 'components/LandingSections.tsx'),
        content: `'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckoutButton } from '@/components/CheckoutButton';
import { LeadCaptureForm } from '@/components/LeadCaptureForm';

export function SocialProofBar() {
  const badges = ['Next.js 16', 'Drizzle + Neon Postgres', 'Better Auth', 'HMAC Billing Webhooks', 'llms.txt Ready'];
  return (
    <section className="mx-auto max-w-5xl px-6 py-6">
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs ${t.subtle}">
        <span className="font-medium uppercase tracking-wider">Built on:</span>
        {badges.map((b) => (
          <span key={b} className="${t.pill}">
            {b}
          </span>
        ))}
      </div>
    </section>
  );
}

export function ProblemSolutionSection() {
  return (
    <section className="mx-auto grid max-w-5xl gap-4 px-6 py-12 md:grid-cols-2">
      <div className="${t.card}">
        <div className="text-xs font-semibold uppercase tracking-wider ${t.subtle}">The Old Way</div>
        <h3 className="mt-2 text-lg font-semibold ${t.heading}">Days of boilerplate glue</h3>
        <ul className="mt-3 space-y-2 text-sm ${t.muted}">
          <li>• Hand-wiring auth tables, OAuth callbacks, and sign-out flows</li>
          <li>• Debugging webhook signatures and duplicate subscription rows</li>
          <li>• Shipping without llms.txt, security headers, or refund policies</li>
        </ul>
      </div>
      <div className="${t.cardHi}">
        <div className="text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-[#059669]' : 'text-[#6ee7b7]'}">With ${brand}</div>
        <h3 className="mt-2 text-lg font-semibold ${t.heading}">Launch-ready in one afternoon</h3>
        <ul className="mt-3 space-y-2 text-sm ${t.muted}">
          <li>• Canonical Postgres schema + Email/OAuth sign-in out of the box</li>
          <li>• Verified webhooks, idempotent billing sync, and customer portal</li>
          <li>• Audited for SEO, AI crawlers, Markdown negotiation, and MoR review</li>
        </ul>
      </div>
    </section>
  );
}

export function FeaturesGrid() {
  const items = [
    { title: 'Auth & Postgres wired', desc: 'Better Auth 4-table schema, email + OAuth login, and Drizzle Postgres ready on day one.' },
    { title: 'Real billing loop', desc: 'Checkout, HMAC-verified webhooks, subscription sync, and self-serve billing portal.' },
    { title: 'AI-discoverable & compliant', desc: 'Includes llms.txt, JSON-LD, Markdown negotiation, plus Privacy, Terms, and Refund pages.' }
  ];
  return (
    <section className="mx-auto grid max-w-5xl gap-4 px-6 py-14 md:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="${t.card}">
          <h3 className="text-base font-semibold ${t.heading}">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed ${t.muted}">{item.desc}</p>
        </div>
      ))}
    </section>
  );
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const priceLabel = annual ? '$15/mo' : '$19/mo';
  const subLabel = annual ? 'Billed $180/year (save 20%)' : 'Billed monthly · cancel anytime';

  return (
    <section id="pricing" className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-semibold ${t.heading}">Simple pricing</h2>
      <p className="mt-2 text-center text-sm ${t.muted}">Start free, upgrade when you need production scale.</p>
      <div className="mt-6 flex justify-center">
        <div className="${t.toggleWrap}">
          <button type="button" onClick={() => setAnnual(false)} className={annual ? '${t.toggleOff}' : '${t.toggleOn}'}>
            Monthly
          </button>
          <button type="button" onClick={() => setAnnual(true)} className={annual ? '${t.toggleOn}' : '${t.toggleOff}'}>
            Yearly · Save 20%
          </button>
        </div>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="${t.card}">
          <div className="text-sm ${t.muted}">Starter</div>
          <div className="mt-2 text-3xl font-semibold ${t.heading}">$0</div>
          <p className="mt-2 text-sm ${t.muted}">Try the core workflow free with email or OAuth sign-in.</p>
          <Link href="/login" className="mt-6 inline-block ${t.ghostBtn}">
            Get Started Free
          </Link>
        </div>
        <div className="${t.cardHi}">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium ${isLight ? 'text-[#059669]' : 'text-[#6ee7b7]'}">Pro</span>
            <span className="${t.pill}">Most Popular</span>
          </div>
          <div className="mt-2 text-3xl font-semibold ${t.heading}">{priceLabel}</div>
          <p className="mt-1 text-xs ${t.subtle}">{subLabel}</p>
          <p className="mt-2 text-sm ${t.muted}">Unlimited usage, webhook-synced access, and self-serve billing portal.</p>
          <CheckoutButton
            label={annual ? 'Upgrade Yearly ($180/yr)' : 'Upgrade to Pro'}
            className="mt-6 inline-block ${t.accentBtn}"
          />
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection() {
  const quotes = [
    { quote: 'Replaced two weekends of auth and Stripe webhook debugging with one clean scaffold.', author: 'Alex Rivera', role: 'Indie Maker' },
    { quote: 'Our payment processor approved our compliance checklist on the very first review.', author: 'Maya Chen', role: 'Founder, SaaS Studio' },
    { quote: 'AI search crawlers actually read our llms.txt and Markdown docs out of the box.', author: 'Jordan Brooks', role: 'Solo Developer' }
  ];
  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <div className="grid gap-4 md:grid-cols-3">
        {quotes.map((q) => (
          <figure key={q.author} className="${t.card}">
            <blockquote className="text-sm leading-relaxed ${t.heading}">&ldquo;{q.quote}&rdquo;</blockquote>
            <figcaption className="mt-4 text-xs ${t.subtle}">
              <span className="font-medium ${t.heading}">{q.author}</span> · {q.role}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-14 text-center">
      <div className="${t.surface}">
        <h2 className="text-2xl font-semibold ${t.heading}">Ready to launch with ${brand}?</h2>
        <p className="mt-2 text-sm ${t.muted}">Get product updates or jump straight into your workspace.</p>
        <LeadCaptureForm source="cta" />
      </div>
    </section>
  );
}

export function FaqSection() {
  const faqs = [
    { q: 'Can I cancel anytime?', a: 'Yes — open the billing portal directly from your dashboard to cancel or change plans in one click.' },
    { q: 'What happens after I upgrade?', a: 'A signed webhook updates your subscription row idempotently in Postgres and unlocks Pro immediately.' },
    { q: 'How do I get support?', a: 'Email support@${domain} and we respond within 24 hours.' }
  ];
  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h2 className="text-center text-2xl font-semibold ${t.heading}">FAQ</h2>
      <div className="mt-6 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="${t.card} p-5 group">
            <summary className="cursor-pointer list-none text-sm font-semibold ${t.heading} flex items-center justify-between">
              <span>{f.q}</span>
              <span className="${t.subtle} transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm ${t.muted}">{f.a}</p>
          </details>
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
    <div className="${t.page}">
      <header className="${t.header}">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="font-mono text-sm font-semibold">${brand}</Link>
          <div className="flex items-center gap-4 text-xs ${t.muted}">
            <Link href="/dashboard" className="hover:underline">Dashboard</Link>
            <Link href="/login" className="hover:underline">Sign In</Link>
          </div>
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
import {
  CtaSection,
  FaqSection,
  FeaturesGrid,
  PricingSection,
  ProblemSolutionSection,
  SocialProofBar,
  TestimonialsSection
} from '@/components/LandingSections';

export default function HomePage() {
  return (
    <div className="${t.page}">
      <header className="${t.header}">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <span className="font-mono text-sm font-semibold">${brand}</span>
          <div className="flex items-center gap-4 text-xs ${t.muted}">
            <Link href="/pricing" className="hover:underline">Pricing</Link>
            <Link href="/blog" className="hover:underline">Blog</Link>
            <Link href="/login" className="${t.accentBtn} px-3 py-1.5 text-xs">
              Sign In
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-4xl px-6 pb-8 pt-20 text-center">
          <div className="mb-4 flex justify-center">
            <span className="${t.pill}">Theme: ${theme} · AI-Discoverable SaaS</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight ${t.heading} sm:text-6xl">${brand}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg ${t.muted}">
            Ship faster with an AI-discoverable, compliance-ready SaaS built on Next.js, Better Auth, and Postgres.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="${t.accentBtn} px-6 py-3">
              Get Started
            </Link>
            <Link href="/pricing" className="${t.ghostBtn} px-6 py-3">
              View Pricing
            </Link>
          </div>
        </section>
        <SocialProofBar />
        <ProblemSolutionSection />
        <FeaturesGrid />
        <PricingSection />
        <TestimonialsSection />
        <CtaSection />
        <FaqSection />
      </main>
      <footer className="${t.footer} py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs ${t.subtle}">
          <span>${brand}</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:underline">Privacy</Link>
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/refund" className="hover:underline">Refund</Link>
            <a href="mailto:support@${domain}" className="hover:underline">support@${domain}</a>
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
        content: `import { boolean, jsonb, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// Better Auth canonical tables (drizzleAdapter provider: 'pg')
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  role: text('role').default('user').notNull(),
  customerId: text('customer_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const users = user;

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// SaaS Billing & Leads tables
export const subscriptions = pgTable('subscriptions', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  customerEmail: text('customer_email'),
  provider: text('provider').notNull(),
  externalCustomerId: text('external_customer_id'),
  externalSubscriptionId: text('external_subscription_id').unique(),
  priceId: text('price_id'),
  plan: text('plan').notNull().default('free'),
  status: text('status').notNull().default('active'),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').default(false).notNull(),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  customerEmail: text('customer_email'),
  provider: text('provider').notNull(),
  externalId: text('external_id').unique(),
  amountUsd: numeric('amount_usd', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('usd').notNull(),
  status: text('status').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const webhookEvents = pgTable('webhook_events', {
  id: text('id').primaryKey(),
  provider: text('provider').notNull(),
  eventType: text('event_type').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).defaultNow().notNull()
});

export const leads = pgTable('leads', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  source: text('source').default('landing').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'db/index.ts'),
        content: `import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured.');
  return drizzle(neon(url), { schema });
}

export { schema };
`
      });
      if (hasAuth || hasBilling) {
        warnings.push(
          'db was added after auth/billing — re-run `okship add auth --force` and/or `okship add billing --force` to wire Drizzle persistence.'
        );
      }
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
        ? `import { drizzleAdapter } from 'better-auth/adapters/drizzle';\nimport { getDb, isDbConfigured } from '@/db';\nimport * as schema from '@/db/schema';\n`
        : '';
      const dbOption = hasDb
        ? `    database: isDbConfigured() ? drizzleAdapter(getDb(), { provider: 'pg', schema }) : undefined,\n`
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
        rel: joinPosix(srcPrefix, 'components/AuthForm.tsx'),
        content: `'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SocialSignInButtons } from '@/components/SocialSignInButtons';

export function AuthForm({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email';
      const payload =
        mode === 'signup'
          ? { name: name.trim() || email.split('@')[0], email: email.trim(), password, callbackURL }
          : { email: email.trim(), password, callbackURL };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.message ?? data.error ?? 'Authentication failed.');
        return;
      }
      router.push(callbackURL);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={onSubmit} className="space-y-3">
        {mode === 'signup' && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (min 8 chars)"
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create Account' : 'Sign In with Email'}
        </button>
        {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
      </form>

      <div className="text-center text-xs text-[#98a1b0]">
        {mode === 'signin' ? (
          <button type="button" onClick={() => setMode('signup')} className="hover:text-white underline">
            Need an account? Sign up
          </button>
        ) : (
          <button type="button" onClick={() => setMode('signin')} className="hover:text-white underline">
            Already have an account? Sign in
          </button>
        )}
      </div>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#232832]" />
        <span className="mx-3 text-[11px] uppercase tracking-wider text-[#667085]">or</span>
        <div className="flex-grow border-t border-[#232832]" />
      </div>

      <SocialSignInButtons callbackURL={callbackURL} />
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'components/SignOutButton.tsx'),
        content: `'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onSignOut = async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/sign-out', { method: 'POST' });
    } finally {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={onSignOut}
      className="rounded-lg border border-[#232832] px-3 py-1.5 text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white disabled:opacity-60"
    >
      {busy ? 'Signing out…' : 'Sign Out'}
    </button>
  );
}
`
      });
      files.push({
        rel: joinPosix(srcPrefix, 'components/DashboardBillingBar.tsx'),
        content: `'use client';

import { useEffect, useState } from 'react';

interface BillingStatus {
  configured: boolean;
  provider?: string;
  entitlement?: {
    hasAccess: boolean;
    plan: string;
    status: string;
    customerId: string | null;
    currentPeriodEnd: string | null;
  };
}

export function DashboardBillingBar() {
  const [state, setState] = useState<BillingStatus | null>(null);
  const [busy, setBusy] = useState<'checkout' | 'portal' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/billing/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setState(d as BillingStatus);
      })
      .catch(() => {});
  }, []);

  if (!state?.configured || !state.entitlement) return null;
  const ent = state.entitlement;

  const launch = async (kind: 'checkout' | 'portal') => {
    setBusy(kind);
    setError(null);
    try {
      const res = await fetch(\`/api/billing/\${kind}\`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? \`Unable to open \${kind}.\`);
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
    <div className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#667085]">Subscription</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-base font-semibold capitalize text-white">{ent.plan}</span>
            <span
              className={\`rounded-full px-2 py-0.5 text-xs \${
                ent.hasAccess ? 'bg-[#10b981]/15 text-[#6ee7b7]' : 'bg-[#232832] text-[#98a1b0]'
              }\`}
            >
              {ent.hasAccess ? ent.status : 'free'}
            </span>
          </div>
          {ent.currentPeriodEnd && (
            <p className="mt-1 text-xs text-[#667085]">
              Renews / ends {new Date(ent.currentPeriodEnd).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {ent.customerId ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => launch('portal')}
              className="rounded-xl border border-[#232832] px-4 py-2 text-xs font-medium text-white hover:border-[#10b981] disabled:opacity-60"
            >
              {busy === 'portal' ? 'Opening…' : 'Manage Billing'}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => launch('checkout')}
              className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {busy === 'checkout' ? 'Redirecting…' : 'Upgrade to Pro'}
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-3 text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
`
      });
      files.push({
        rel: joinPosix(appRoot, 'login/page.tsx'),
        content: `import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';

export default async function LoginPage(props: { searchParams?: Promise<{ next?: string }> }) {
  const sp = (await props.searchParams) ?? {};
  const nextPath = sp.next && sp.next.startsWith('/') ? sp.next : '/dashboard';
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
        <h1 className="text-xl font-semibold text-white">Sign in to ${brand}</h1>
        <p className="mt-1 mb-6 text-sm text-[#98a1b0]">
          Use email &amp; password or configure GitHub/Google OAuth in <code className="font-mono text-white">.env.local</code>.
        </p>
        <AuthForm callbackURL={nextPath} />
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
        content: `import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth';
import { SignOutButton } from '@/components/SignOutButton';
import { DashboardBillingBar } from '@/components/DashboardBillingBar';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/login');

  const checklist = [
    {
      label: 'Database (DATABASE_URL)',
      ready: Boolean(process.env.DATABASE_URL),
      hint: 'Run okship db setup --json or set DATABASE_URL in .env.local'
    },
    {
      label: 'Auth Secret (BETTER_AUTH_SECRET)',
      ready: Boolean(process.env.BETTER_AUTH_SECRET),
      hint: 'Auto-generated in .env.local by okship add auth'
    },
    {
      label: 'Billing Key (Stripe / Paddle / Creem)',
      ready: Boolean(
        process.env.STRIPE_SECRET_KEY || process.env.PADDLE_API_KEY || process.env.CREEM_API_KEY
      ),
      hint: 'Run okship billing setup --json to configure Stripe automatically'
    },
    {
      label: 'Email (RESEND_API_KEY)',
      ready: Boolean(process.env.RESEND_API_KEY),
      hint: 'Set RESEND_API_KEY in .env.local to send welcome & receipt emails'
    }
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-5">
        <div>
          <Link href="/" className="font-mono text-xs text-[#667085] hover:text-white">${brand}</Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">Workspace</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/pricing" className="text-xs text-[#98a1b0] hover:text-white">Pricing</Link>
          <SignOutButton />
        </div>
      </header>

      <p className="mt-4 text-sm text-[#98a1b0]">
        Signed in as <span className="text-white">{session.user.email}</span>
      </p>

      <DashboardBillingBar />

      <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
        <h2 className="text-sm font-semibold text-white">Production Readiness Checklist</h2>
        <p className="mt-1 text-xs text-[#667085]">Shows env var presence only (values are never exposed).</p>
        <div className="mt-4 space-y-2.5">
          {checklist.map((item) => (
            <div key={item.label} className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-3">
              <div>
                <div className="text-sm font-medium text-white">
                  <span className={item.ready ? 'mr-2 text-[#10b981]' : 'mr-2 text-[#f59e0b]'}>
                    {item.ready ? '✓' : '●'}
                  </span>
                  {item.label}
                </div>
                {!item.ready && <div className="mt-0.5 pl-5 text-xs text-[#667085]">{item.hint}</div>}
              </div>
              <span
                className={\`rounded-full px-2.5 py-0.5 font-mono text-[11px] \${
                  item.ready ? 'bg-[#10b981]/15 text-[#6ee7b7]' : 'bg-[#232832] text-[#98a1b0]'
                }\`}
              >
                {item.ready ? 'configured' : 'missing'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
`
      });
      if (!hasDb) {
        warnings.push('db module not detected — run `okship add db --json` first to persist users and sessions in Postgres.');
      }
      envLocalDefaults['BETTER_AUTH_SECRET'] = crypto.randomBytes(32).toString('hex');
      envLocalDefaults['BETTER_AUTH_URL'] = 'http://localhost:3000';
      humanActions.push(`Set OAuth callback URLs to https://${domain}/api/auth/callback/github and /google.`);
      humanActions.push('BETTER_AUTH_SECRET and BETTER_AUTH_URL were auto-initialized in .env.local (set production values in Vercel).');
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
  userId?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface NormalizedBillingEvent {
  eventId: string;
  eventType: string;
  provider: BillingProvider;
  kind: 'subscription_upsert' | 'subscription_cancel' | 'order_paid' | 'ignored';
  userId?: string;
  customerEmail?: string;
  customerId?: string;
  subscriptionId?: string;
  priceId?: string;
  plan?: string;
  status?: string;
  amountUsd?: string;
  currency?: string;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  externalOrderId?: string;
  raw?: Record<string, unknown>;
}

export async function createCheckoutUrl(input: CheckoutInput): Promise<{ url: string; provider: BillingProvider }> {
  if (ACTIVE_BILLING_PROVIDER === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const priceId = input.priceId ?? process.env.STRIPE_PRICE_ID ?? '';
    if (!priceId) throw new Error('STRIPE_PRICE_ID is not configured.');
    const body = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      success_url: input.successUrl,
      cancel_url: input.cancelUrl
    });
    if (input.customerEmail) body.set('customer_email', input.customerEmail);
    if (input.userId) {
      body.set('client_reference_id', input.userId);
      body.set('metadata[userId]', input.userId);
      body.set('subscription_data[metadata][userId]', input.userId);
    }
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(\`Stripe checkout failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error('Stripe response missing checkout URL.');
    return { url: data.url, provider: 'stripe' };
  }

  if (ACTIVE_BILLING_PROVIDER === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const priceId = input.priceId ?? process.env.PADDLE_PRICE_ID ?? '';
    if (!priceId) throw new Error('PADDLE_PRICE_ID is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(\`\${base}/transactions\`, {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/json' },
      body: JSON.stringify({
        items: [{ price_id: priceId, quantity: 1 }],
        custom_data: input.userId ? { userId: input.userId } : undefined,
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
  const productId = input.priceId ?? process.env.CREEM_PRODUCT_ID ?? '';
  if (!productId) throw new Error('CREEM_PRODUCT_ID is not configured.');
  const res = await fetch('https://api.creem.io/v1/checkouts', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      product_id: productId,
      success_url: input.successUrl,
      metadata: input.userId ? { userId: input.userId } : undefined,
      customer: input.customerEmail ? { email: input.customerEmail } : undefined
    })
  });
  if (!res.ok) throw new Error(\`Creem checkout failed: HTTP \${res.status}\`);
  const data = (await res.json()) as { checkout_url?: string };
  if (!data.checkout_url) throw new Error('Creem response missing checkout_url.');
  return { url: data.checkout_url, provider: 'creem' };
}

export async function createBillingPortalUrl(opts: {
  customerId: string;
  returnUrl: string;
  provider?: BillingProvider;
}): Promise<{ url: string; provider: BillingProvider }> {
  const active = opts.provider ?? ACTIVE_BILLING_PROVIDER;
  if (active === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not configured.');
    const body = new URLSearchParams({
      customer: opts.customerId,
      return_url: opts.returnUrl
    });
    const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error(\`Stripe billing portal failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error('Stripe portal response missing URL.');
    return { url: data.url, provider: 'stripe' };
  }

  if (active === 'paddle') {
    const key = process.env.PADDLE_API_KEY;
    if (!key) throw new Error('PADDLE_API_KEY is not configured.');
    const base = key.startsWith('pdl_sdbx_') ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
    const res = await fetch(\`\${base}/customers/\${encodeURIComponent(opts.customerId)}/portal-sessions\`, {
      method: 'POST',
      headers: { authorization: \`Bearer \${key}\`, 'content-type': 'application/json' },
      body: JSON.stringify({})
    });
    if (!res.ok) throw new Error(\`Paddle portal failed: HTTP \${res.status}\`);
    const data = (await res.json()) as { data?: { urls?: { general?: { overview?: string } } } };
    const url = data.data?.urls?.general?.overview;
    if (!url) throw new Error('Paddle portal response missing URL.');
    return { url, provider: 'paddle' };
  }

  const key = process.env.CREEM_API_KEY;
  if (!key) throw new Error('CREEM_API_KEY is not configured.');
  const res = await fetch('https://api.creem.io/v1/customers/billing', {
    method: 'POST',
    headers: { 'x-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ customer_id: opts.customerId })
  });
  if (!res.ok) throw new Error(\`Creem portal failed: HTTP \${res.status}\`);
  const data = (await res.json()) as { customer_portal_link?: string };
  if (!data.customer_portal_link) throw new Error('Creem portal response missing URL.');
  return { url: data.customer_portal_link, provider: 'creem' };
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

export function normalizeWebhookEvent(
  provider: BillingProvider,
  payload: Record<string, unknown>
): NormalizedBillingEvent {
  const eventId = String(payload.id ?? payload.event_id ?? crypto.randomUUID());
  const eventType = String(payload.type ?? payload.event_type ?? payload.eventType ?? 'unknown');

  if (provider === 'stripe') {
    const obj = ((payload.data as { object?: Record<string, unknown> } | undefined)?.object ?? {}) as Record<string, unknown>;
    const meta = (obj.metadata as Record<string, unknown> | undefined) ?? {};
    const userId = (obj.client_reference_id as string | undefined) ?? (meta.userId as string | undefined);
    const customerEmail =
      (obj.customer_email as string | undefined) ??
      ((obj.customer_details as { email?: string } | undefined)?.email);
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;

    if (eventType === 'checkout.session.completed') {
      const subId = typeof obj.subscription === 'string' ? obj.subscription : undefined;
      const amountTotal = typeof obj.amount_total === 'number' ? (obj.amount_total / 100).toFixed(2) : undefined;
      return {
        eventId,
        eventType,
        provider,
        kind: subId ? 'subscription_upsert' : 'order_paid',
        userId,
        customerEmail,
        customerId,
        subscriptionId: subId,
        plan: 'pro',
        status: 'active',
        amountUsd: amountTotal ?? '0.00',
        currency: String(obj.currency ?? 'usd'),
        externalOrderId: String(obj.id ?? eventId),
        raw: obj
      };
    }

    if (eventType === 'customer.subscription.created' || eventType === 'customer.subscription.updated') {
      const periodEndSec = typeof obj.current_period_end === 'number' ? obj.current_period_end : undefined;
      const items = (obj.items as { data?: Array<{ price?: { id?: string } }> } | undefined)?.data ?? [];
      const status = String(obj.status ?? 'active');
      return {
        eventId,
        eventType,
        provider,
        kind: status === 'canceled' ? 'subscription_cancel' : 'subscription_upsert',
        userId,
        customerId,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        priceId: items[0]?.price?.id,
        plan: status === 'canceled' ? 'free' : 'pro',
        status,
        cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end),
        currentPeriodEnd: periodEndSec ? new Date(periodEndSec * 1000) : null,
        raw: obj
      };
    }

    if (eventType === 'customer.subscription.deleted') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        userId,
        customerId,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'free',
        status: 'canceled',
        raw: obj
      };
    }

    if (eventType === 'invoice.paid') {
      const amountPaid = typeof obj.amount_paid === 'number' ? (obj.amount_paid / 100).toFixed(2) : '0.00';
      return {
        eventId,
        eventType,
        provider,
        kind: 'order_paid',
        customerEmail: typeof obj.customer_email === 'string' ? obj.customer_email : undefined,
        customerId,
        subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : undefined,
        amountUsd: amountPaid,
        currency: String(obj.currency ?? 'usd'),
        status: 'paid',
        externalOrderId: String(obj.id ?? eventId),
        raw: obj
      };
    }
  }

  if (provider === 'paddle') {
    const data = (payload.data as Record<string, unknown> | undefined) ?? {};
    const custom = (data.custom_data as Record<string, unknown> | undefined) ?? {};
    const subId = typeof data.id === 'string' && eventType.startsWith('subscription.') ? data.id : undefined;
    if (eventType === 'subscription.activated' || eventType === 'subscription.updated') {
      return {
        eventId,
        eventType,
        provider,
        kind: data.status === 'canceled' ? 'subscription_cancel' : 'subscription_upsert',
        userId: typeof custom.userId === 'string' ? custom.userId : undefined,
        customerId: typeof data.customer_id === 'string' ? data.customer_id : undefined,
        subscriptionId: subId,
        plan: data.status === 'canceled' ? 'free' : 'pro',
        status: String(data.status ?? 'active'),
        raw: data
      };
    }
    if (eventType === 'subscription.canceled') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        customerId: typeof data.customer_id === 'string' ? data.customer_id : undefined,
        subscriptionId: subId,
        plan: 'free',
        status: 'canceled',
        raw: data
      };
    }
  }

  if (provider === 'creem') {
    const obj = (payload.object as Record<string, unknown> | undefined) ?? {};
    const meta = (obj.metadata as Record<string, unknown> | undefined) ?? {};
    const customer = (obj.customer as { id?: string; email?: string } | undefined) ?? {};
    if (eventType === 'checkout.completed' || eventType === 'subscription.active') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_upsert',
        userId: typeof meta.userId === 'string' ? meta.userId : undefined,
        customerId: customer.id,
        customerEmail: customer.email,
        subscriptionId: typeof obj.subscription === 'string' ? obj.subscription : typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'pro',
        status: 'active',
        raw: obj
      };
    }
    if (eventType === 'subscription.canceled' || eventType === 'subscription.expired') {
      return {
        eventId,
        eventType,
        provider,
        kind: 'subscription_cancel',
        customerId: customer.id,
        subscriptionId: typeof obj.id === 'string' ? obj.id : undefined,
        plan: 'free',
        status: 'canceled',
        raw: obj
      };
    }
  }

  return { eventId, eventType, provider, kind: 'ignored' };
}
`
      });

      const entDbCode = hasDb
        ? `import crypto from 'node:crypto';
import { desc, eq, or } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { orders, subscriptions, user, webhookEvents } from '@/db/schema';
import type { NormalizedBillingEvent } from '@/lib/billing';

export interface UserEntitlement {
  hasAccess: boolean;
  plan: string;
  status: string;
  customerId: string | null;
  currentPeriodEnd: string | null;
}

export async function getUserEntitlement(opts: {
  userId?: string | null;
  email?: string | null;
}): Promise<UserEntitlement> {
  if (!isDbConfigured() || (!opts.userId && !opts.email)) {
    return { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null };
  }
  const db = getDb();
  const conds = [
    opts.userId ? eq(subscriptions.userId, opts.userId) : undefined,
    opts.email ? eq(subscriptions.customerEmail, opts.email.toLowerCase()) : undefined
  ].filter(Boolean) as Array<ReturnType<typeof eq>>;

  const rows = await db
    .select()
    .from(subscriptions)
    .where(conds.length === 2 ? or(conds[0]!, conds[1]!) : conds[0]!)
    .orderBy(desc(subscriptions.updatedAt))
    .limit(1);

  const sub = rows[0];
  if (!sub) {
    let customerId: string | null = null;
    if (opts.userId) {
      const u = await db.select({ customerId: user.customerId }).from(user).where(eq(user.id, opts.userId)).limit(1);
      customerId = u[0]?.customerId ?? null;
    }
    return { hasAccess: false, plan: 'free', status: 'free', customerId, currentPeriodEnd: null };
  }

  const active = sub.status === 'active' || sub.status === 'trialing';
  return {
    hasAccess: active,
    plan: active ? sub.plan : 'free',
    status: sub.status,
    customerId: sub.externalCustomerId ?? null,
    currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null
  };
}

export async function syncBillingEventToDb(
  event: NormalizedBillingEvent
): Promise<{ persisted: boolean; duplicate: boolean }> {
  if (!isDbConfigured() || event.kind === 'ignored') {
    return { persisted: false, duplicate: false };
  }
  const db = getDb();

  // Idempotency guard: ignore replayed provider events
  const inserted = await db
    .insert(webhookEvents)
    .values({ id: \`\${event.provider}:\${event.eventId}\`, provider: event.provider, eventType: event.eventType })
    .onConflictDoNothing({ target: webhookEvents.id })
    .returning({ id: webhookEvents.id });
  if (inserted.length === 0) {
    return { persisted: false, duplicate: true };
  }

  let resolvedUserId = event.userId ?? null;
  const email = event.customerEmail?.toLowerCase() ?? null;
  if (!resolvedUserId && email) {
    const found = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    resolvedUserId = found[0]?.id ?? null;
  }
  if (!resolvedUserId && event.customerId) {
    const found = await db.select({ id: user.id }).from(user).where(eq(user.customerId, event.customerId)).limit(1);
    resolvedUserId = found[0]?.id ?? null;
  }
  if (resolvedUserId && event.customerId) {
    await db
      .update(user)
      .set({ customerId: event.customerId, updatedAt: new Date() })
      .where(eq(user.id, resolvedUserId));
  }

  if ((event.kind === 'subscription_upsert' || event.kind === 'subscription_cancel') && event.subscriptionId) {
    await db
      .insert(subscriptions)
      .values({
        id: \`sub_\${crypto.randomBytes(8).toString('hex')}\`,
        userId: resolvedUserId,
        customerEmail: email,
        provider: event.provider,
        externalCustomerId: event.customerId ?? null,
        externalSubscriptionId: event.subscriptionId,
        priceId: event.priceId ?? null,
        plan: event.plan ?? (event.kind === 'subscription_cancel' ? 'free' : 'pro'),
        status: event.status ?? (event.kind === 'subscription_cancel' ? 'canceled' : 'active'),
        cancelAtPeriodEnd: Boolean(event.cancelAtPeriodEnd),
        currentPeriodEnd: event.currentPeriodEnd ?? null,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: subscriptions.externalSubscriptionId,
        set: {
          userId: resolvedUserId,
          customerEmail: email,
          externalCustomerId: event.customerId ?? null,
          priceId: event.priceId ?? null,
          plan: event.plan ?? (event.kind === 'subscription_cancel' ? 'free' : 'pro'),
          status: event.status ?? (event.kind === 'subscription_cancel' ? 'canceled' : 'active'),
          cancelAtPeriodEnd: Boolean(event.cancelAtPeriodEnd),
          currentPeriodEnd: event.currentPeriodEnd ?? null,
          updatedAt: new Date()
        }
      });
  }

  if (event.kind === 'order_paid' || (event.kind === 'subscription_upsert' && event.externalOrderId)) {
    await db
      .insert(orders)
      .values({
        id: \`ord_\${crypto.randomBytes(8).toString('hex')}\`,
        userId: resolvedUserId,
        customerEmail: email,
        provider: event.provider,
        externalId: event.externalOrderId ?? event.eventId,
        amountUsd: event.amountUsd ?? '0.00',
        currency: event.currency ?? 'usd',
        status: event.status ?? 'paid',
        metadata: event.raw ?? {}
      })
      .onConflictDoNothing({ target: orders.externalId });
  }

  return { persisted: true, duplicate: false };
}
`
        : `import type { NormalizedBillingEvent } from '@/lib/billing';

export interface UserEntitlement {
  hasAccess: boolean;
  plan: string;
  status: string;
  customerId: string | null;
  currentPeriodEnd: string | null;
}

export async function getUserEntitlement(): Promise<UserEntitlement> {
  return { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null };
}

export async function syncBillingEventToDb(
  _event: NormalizedBillingEvent
): Promise<{ persisted: boolean; duplicate: boolean }> {
  return { persisted: false, duplicate: false };
}
`;
      files.push({
        rel: joinPosix(srcPrefix, 'lib/entitlements.ts'),
        content: entDbCode
      });

      const checkoutAuthImport = hasAuth ? `import { getAuth } from '@/lib/auth';\n` : '';
      const checkoutSessionBlock = hasAuth
        ? `    const session = await getAuth().api.getSession({ headers: req.headers });\n    const userId = session?.user.id;\n    const customerEmail = body.email ?? session?.user.email;\n`
        : `    const userId: string | undefined = undefined;\n    const customerEmail = body.email;\n`;
      files.push({
        rel: joinPosix(appRoot, 'api/billing/checkout/route.ts'),
        content: `import { NextRequest, NextResponse } from 'next/server';
import { createCheckoutUrl } from '@/lib/billing';
${checkoutAuthImport}
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string; priceId?: string };
    const origin = req.nextUrl.origin;
${checkoutSessionBlock}    const result = await createCheckoutUrl({
      userId,
      customerEmail,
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

      const portalCode = hasAuth
        ? `import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { createBillingPortalUrl } from '@/lib/billing';
import { getUserEntitlement } from '@/lib/entitlements';

export async function POST(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const ent = await getUserEntitlement({ userId: session.user.id, email: session.user.email });
  if (!ent.customerId) {
    return NextResponse.json({ error: 'No billing customer found for this account yet.' }, { status: 404 });
  }
  try {
    const res = await createBillingPortalUrl({
      customerId: ent.customerId,
      returnUrl: \`\${req.nextUrl.origin}/dashboard\`
    });
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
`
        : `import { NextRequest, NextResponse } from 'next/server';
import { createBillingPortalUrl } from '@/lib/billing';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { customerId?: string };
  if (!body.customerId) {
    return NextResponse.json({ error: 'customerId is required (install auth module for automatic lookup).' }, { status: 400 });
  }
  try {
    const res = await createBillingPortalUrl({
      customerId: body.customerId,
      returnUrl: \`\${req.nextUrl.origin}/dashboard\`
    });
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
`;
      files.push({
        rel: joinPosix(appRoot, 'api/billing/portal/route.ts'),
        content: portalCode
      });

      const statusCode = hasAuth
        ? `import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';
import { ACTIVE_BILLING_PROVIDER } from '@/lib/billing';
import { getUserEntitlement } from '@/lib/entitlements';

export async function GET(req: NextRequest) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const entitlement = await getUserEntitlement({ userId: session.user.id, email: session.user.email });
  return NextResponse.json({ configured: true, provider: ACTIVE_BILLING_PROVIDER, entitlement });
}
`
        : `import { NextResponse } from 'next/server';
import { ACTIVE_BILLING_PROVIDER } from '@/lib/billing';

export async function GET() {
  return NextResponse.json({
    configured: true,
    provider: ACTIVE_BILLING_PROVIDER,
    entitlement: { hasAccess: false, plan: 'free', status: 'free', customerId: null, currentPeriodEnd: null }
  });
}
`;
      files.push({
        rel: joinPosix(appRoot, 'api/billing/status/route.ts'),
        content: statusCode
      });

      files.push({
        rel: joinPosix(appRoot, 'api/webhooks/billing/route.ts'),
        content: `import { NextRequest, NextResponse } from 'next/server';
import { ACTIVE_BILLING_PROVIDER, normalizeWebhookEvent, verifyWebhookSignature } from '@/lib/billing';
import { syncBillingEventToDb } from '@/lib/entitlements';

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

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const event = normalizeWebhookEvent(ACTIVE_BILLING_PROVIDER, payload);
  const synced = await syncBillingEventToDb(event);

  return NextResponse.json({
    received: true,
    provider: ACTIVE_BILLING_PROVIDER,
    event_type: event.eventType,
    kind: event.kind,
    persisted: synced.persisted,
    duplicate: synced.duplicate
  });
}
`
      });
      if (!hasDb) {
        warnings.push('db module not detected — run `okship add db --json` then `okship add billing --force` so webhooks persist subscriptions & orders to Postgres.');
      }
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

export async function sendWelcomeEmail(opts: { to: string; name?: string }) {
  const greeting = opts.name ? \`Hi \${opts.name},\` : 'Welcome,';
  return sendEmail({
    to: opts.to,
    subject: 'Welcome to ${brand}',
    html: \`<p>\${greeting}</p><p>Thanks for joining <strong>${brand}</strong>. Open your <a href="https://${domain}/dashboard">dashboard</a> anytime to get started.</p>\`
  });
}

export async function sendPaymentReceiptEmail(opts: { to: string; plan: string; amountUsd: string }) {
  return sendEmail({
    to: opts.to,
    subject: 'Your ${brand} receipt',
    html: \`<p>Thanks for upgrading to <strong>\${opts.plan}</strong> ($\${opts.amountUsd} USD).</p><p>You can manage or cancel your subscription anytime from your <a href="https://${domain}/dashboard">dashboard</a>.</p>\`
  });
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
  let envLocalInitialized: string[] = [];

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

    if (Object.keys(envLocalDefaults).length > 0) {
      envLocalInitialized = upsertEnvLocal(cwd, envLocalDefaults, { overwrite: false });
    }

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
    theme,
    files_written: written,
    conflicts,
    deps_added: depsAdded,
    dev_deps_added: devDepsAdded,
    env_keys_added: envKeysAdded,
    ...(envLocalInitialized.length ? { env_local_keys_initialized: envLocalInitialized } : {}),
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

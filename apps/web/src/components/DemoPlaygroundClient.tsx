'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { SiteHeader } from './SiteHeader';
import { trackUserAction } from './TelemetryBeacon';

type DemoTheme = 'obsidian' | 'alabaster' | 'terminal';
type DemoProvider = 'stripe' | 'lemonsqueezy' | 'paddle' | 'creem';
type DemoStack = 'ai-saas' | 'saas';
type DemoTab = 'landing' | 'workspace' | 'admin';

interface DemoTx {
  id: string;
  delta: number;
  reason: string;
  ts: string;
}

interface DemoLead {
  id: string;
  email: string;
  source: string;
  ts: string;
}

interface DemoOrder {
  id: string;
  email: string;
  provider: DemoProvider;
  plan: string;
  amountUsd: number;
  status: string;
}

interface DemoWebhook {
  id: string;
  provider: DemoProvider;
  headerName: string;
  headerValue: string;
  eventType: string;
  kind: string;
  duplicate: boolean;
  payload: string;
}

const THEME_STYLES: Record<
  DemoTheme,
  {
    label: string;
    frame: string;
    card: string;
    cardHi: string;
    heading: string;
    muted: string;
    subtle: string;
    pill: string;
    accentBtn: string;
    ghostBtn: string;
    input: string;
  }
> = {
  obsidian: {
    label: 'Obsidian',
    frame: 'border-[#232832] bg-[#0b0d10] text-[#f4f4f5]',
    card: 'rounded-2xl border border-[#232832] bg-[#111419] p-5',
    cardHi: 'rounded-2xl border border-[#10b981]/60 bg-[#111419] p-5',
    heading: 'text-white',
    muted: 'text-[#98a1b0]',
    subtle: 'text-[#667085]',
    pill: 'rounded-full bg-[#10b981]/15 px-2.5 py-0.5 text-xs font-medium text-[#6ee7b7]',
    accentBtn: 'rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399]',
    ghostBtn: 'rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2 text-xs font-semibold text-white hover:border-[#10b981]',
    input: 'rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 text-xs text-white placeholder-[#667085]'
  },
  alabaster: {
    label: 'Alabaster',
    frame: 'border-[#cbd5e1] bg-[#fafafa] text-[#0f172a]',
    card: 'rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm',
    cardHi: 'rounded-2xl border-2 border-[#059669] bg-white p-5 shadow-md',
    heading: 'text-[#0f172a]',
    muted: 'text-[#475569]',
    subtle: 'text-[#64748b]',
    pill: 'rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-medium text-[#047857]',
    accentBtn: 'rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]',
    ghostBtn: 'rounded-xl border border-[#cbd5e1] bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#059669]',
    input: 'rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-xs text-[#0f172a] placeholder-[#94a3b8]'
  },
  terminal: {
    label: 'Terminal',
    frame: 'border-[#1c2b21] bg-[#070b08] text-[#e4f5ea]',
    card: 'rounded-xl border border-[#1c2b21] bg-[#0c140f] p-5',
    cardHi: 'rounded-xl border border-[#10b981] bg-[#0d1812] p-5 shadow-[0_0_24px_rgba(16,185,129,0.12)]',
    heading: 'font-mono-tabular text-[#ecfdf5]',
    muted: 'text-[#8da898]',
    subtle: 'font-mono-tabular text-[#5b7a68]',
    pill: 'rounded-md border border-[#1c3828] bg-[#0d1f15] px-2.5 py-0.5 font-mono-tabular text-xs font-medium text-[#34d399]',
    accentBtn: 'rounded-lg bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#041d11] hover:bg-[#34d399]',
    ghostBtn: 'rounded-lg border border-[#24392c] bg-[#0c140f] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#d1fae5] hover:border-[#f59e0b] hover:text-[#fcd34d]',
    input: 'rounded-lg border border-[#1c2b21] bg-[#070b08] px-3 py-2 font-mono-tabular text-xs text-[#ecfdf5] placeholder-[#5b7a68]'
  }
};

const PROVIDER_META: Record<DemoProvider, { label: string; header: string; event: string }> = {
  stripe: { label: 'Stripe', header: 'stripe-signature', event: 'checkout.session.completed' },
  lemonsqueezy: { label: 'Lemon Squeezy', header: 'x-signature', event: 'subscription_created' },
  paddle: { label: 'Paddle', header: 'paddle-signature', event: 'subscription.activated' },
  creem: { label: 'Creem', header: 'creem-signature', event: 'checkout.completed' }
};

function fakeHex(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const base = Math.abs(h).toString(16).padStart(8, '0');
  return (base + base + base + base + base + base + base + base).slice(0, 64);
}

export function DemoPlaygroundClient() {
  const [theme, setTheme] = useState<DemoTheme>('obsidian');
  const [provider, setProvider] = useState<DemoProvider>('stripe');
  const [stack, setStack] = useState<DemoStack>('ai-saas');
  const [tab, setTab] = useState<DemoTab>('landing');
  const [annual, setAnnual] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Simulated SaaS database state
  const [plan, setPlan] = useState<'free' | 'pro' | 'lifetime'>('free');
  const [credits, setCredits] = useState(25);
  const [txs, setTxs] = useState<DemoTx[]>([
    { id: 'crx_starter_01', delta: 25, reason: 'starter.grant', ts: 'Just now' }
  ]);
  const [leads, setLeads] = useState<DemoLead[]>([
    { id: 'lead_1', email: 'alex@indiecraft.dev', source: 'landing', ts: '2m ago' },
    { id: 'lead_2', email: 'maya@saasstudio.io', source: 'cta', ts: '1m ago' }
  ]);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [webhooks, setWebhooks] = useState<DemoWebhook[]>([]);
  const [leadInput, setLeadInput] = useState('');
  const [grantEmail, setGrantEmail] = useState('founder@acme.dev');
  const [grantAmount, setGrantAmount] = useState('100');

  // Simulated AI streaming state
  const [prompt, setPrompt] = useState('Write a 3-bullet launch announcement for my AI SaaS');
  const [aiOutput, setAiOutput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const t = THEME_STYLES[theme];
  const cliCmd = `npx okship-hq/cli init my-saas --stack ${stack} --theme ${theme} --provider ${provider} --json`;

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const copyCli = async () => {
    trackUserAction('demo_copy_cli', `${stack}:${provider}:${theme}`);
    try {
      await navigator.clipboard.writeText(cliCmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const simulatePurchase = (kind: 'pro' | 'lifetime' | 'credits') => {
    trackUserAction('demo_webhook', `${provider}:${kind}`);
    const pm = PROVIDER_META[provider];
    const amt = kind === 'lifetime' ? 149 : kind === 'credits' ? 15 : annual ? 180 : 19;
    const bonus = kind === 'lifetime' ? 2000 : kind === 'credits' ? 500 : 500;
    const evtId = `evt_${Date.now().toString(36)}`;
    const eventName =
      kind === 'lifetime' || kind === 'credits'
        ? provider === 'lemonsqueezy'
          ? 'order_created'
          : pm.event
        : pm.event;
    const payloadObj =
      provider === 'lemonsqueezy'
        ? {
            meta: { event_name: eventName, webhook_id: evtId, custom_data: { user_id: 'usr_founder' } },
            data: { id: `ls_${evtId}`, attributes: { user_email: 'founder@acme.dev', total: amt * 100, status: 'active' } }
          }
        : {
            id: evtId,
            type: eventName,
            provider,
            data: { customer_email: 'founder@acme.dev', amount_usd: amt.toFixed(2), mode: kind === 'pro' ? 'subscription' : 'payment' }
          };
    const payload = JSON.stringify(payloadObj, null, 2);
    const sig = fakeHex(`${provider}:${evtId}`);
    const headerValue =
      provider === 'stripe'
        ? `t=${Math.floor(Date.now() / 1000)},v1=${sig}`
        : provider === 'paddle'
          ? `ts=${Math.floor(Date.now() / 1000)};h1=${sig}`
          : sig;

    setWebhooks((prev) => [
      {
        id: evtId,
        provider,
        headerName: pm.header,
        headerValue,
        eventType: eventName,
        kind: kind === 'pro' ? 'subscription_upsert' : 'order_paid',
        duplicate: false,
        payload
      },
      ...prev
    ]);
    setOrders((prev) => [
      {
        id: `ord_${Date.now().toString(36)}`,
        email: 'founder@acme.dev',
        provider,
        plan: kind === 'lifetime' ? 'Lifetime Pass' : kind === 'credits' ? '500 AI Credits' : annual ? 'Pro (Yearly)' : 'Pro (Monthly)',
        amountUsd: amt,
        status: 'paid'
      },
      ...prev
    ]);
    if (kind === 'pro') setPlan('pro');
    if (kind === 'lifetime') setPlan('lifetime');
    setCredits((c) => c + bonus);
    setTxs((prev) => [
      { id: `crx_${Date.now().toString(36)}`, delta: bonus, reason: `${provider}.${kind}_grant`, ts: 'Just now' },
      ...prev
    ]);
    setTab('workspace');
    flash(`Verified ${pm.label} HMAC webhook → +${bonus} credits & $${amt} order synced!`);
  };

  const replayLastWebhook = () => {
    const last = webhooks[0];
    if (!last) return;
    setWebhooks((prev) => [
      {
        ...last,
        id: `${last.id}_replay_${prev.length}`,
        duplicate: true
      },
      ...prev
    ]);
    flash('Idempotency guard caught replay (webhook_events PK conflict → duplicate: true, 0 double-grants).');
  };

  const runAiStream = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || aiBusy) return;
    setAiError(null);
    if (credits <= 0) {
      setAiError('HTTP 402 Payment Required — Out of AI credits. Click "Buy 500 Credits" above to top up.');
      return;
    }
    setAiBusy(true);
    setAiOutput('');
    setCredits((c) => c - 1);
    setTxs((prev) => [
      { id: `crx_${Date.now().toString(36)}`, delta: -1, reason: 'ai.generate', ts: 'Just now' },
      ...prev
    ]);

    const responseText = `// POST /api/ai/generate · HTTP 200 · x-credits-remaining: ${credits - 1}\n\n• Shipped with okship --stack ${stack} (${THEME_STYLES[theme].label} theme + ${PROVIDER_META[provider].label} webhooks)\n• Atomic Postgres credit metering prevented double-spend on "${prompt.trim().slice(0, 56)}"\n• Verified 100/100 SEO, llms.txt, RSS, OG cards, and MoR compliance before launch.`;
    const chunks = responseText.match(/.{1,18}/g) ?? [responseText];
    for (const chunk of chunks) {
      await new Promise((r) => setTimeout(r, 25));
      setAiOutput((prev) => prev + chunk);
    }
    setAiBusy(false);
  };

  const captureLead = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = leadInput.trim().toLowerCase();
    if (!cleaned.includes('@')) return;
    if (leads.some((l) => l.email === cleaned)) {
      flash('Lead already exists (onConflictDoNothing prevented duplicate row).');
      return;
    }
    setLeads((prev) => [{ id: `lead_${Date.now().toString(36)}`, email: cleaned, source: 'demo-cta', ts: 'Just now' }, ...prev]);
    setLeadInput('');
    flash(`Saved ${cleaned} to Postgres leads table — inspect it in Founder Admin.`);
  };

  const grantAdminCredits = (e: FormEvent) => {
    e.preventDefault();
    const n = Math.max(1, Number(grantAmount) || 0);
    setCredits((c) => c + n);
    setTxs((prev) => [
      { id: `crx_${Date.now().toString(36)}`, delta: n, reason: 'admin.grant', ts: 'Just now' },
      ...prev
    ]);
    flash(`Granted +${n} bonus credits to ${grantEmail} via /api/admin/credits.`);
  };

  const exportCsv = () => {
    const csv = ['email,source,created_at', ...leads.map((l) => `"${l.email}","${l.source}","${l.ts}"`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'okship-demo-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
    flash('Exported leads.csv from /api/admin/overview?format=csv.');
  };

  const totalRevenue = orders.reduce((acc, o) => acc + o.amountUsd, 0);

  return (
    <div className="min-h-screen bg-[#0b0d10] console-grid">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#232832] bg-[#111419] px-3 py-1 font-mono-tabular text-xs text-[#10b981]">
              ● INTERACTIVE PLAYGROUND · okship v0.4.1
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Test the entire 9-module AI SaaS stack live
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#98a1b0]">
              Switch themes and billing providers, click checkout to fire a signed HMAC webhook, stream an AI prompt that meters credits atomically, and inspect live revenue &amp; CSV leads in Founder Admin.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="https://okship-showcase.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
            >
              Open Real Live App (100/100) ↗
            </a>
            <Link
              href="/vs/shipfast"
              className="rounded-xl border border-[#232832] bg-[#111419] px-4 py-2 font-mono-tabular text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white"
            >
              Compare vs ShipFast →
            </Link>
          </div>
        </div>

        {/* Controls Bar */}
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div>
              <div className="mb-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#667085]">
                1. Theme (--theme)
              </div>
              <div className="flex gap-1.5">
                {(['obsidian', 'alabaster', 'terminal'] as const).map((th) => (
                  <button
                    key={th}
                    type="button"
                    onClick={() => setTheme(th)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 font-mono-tabular text-xs transition ${
                      theme === th
                        ? 'bg-[#10b981] font-semibold text-[#052e16]'
                        : 'border border-[#232832] bg-[#0b0d10] text-[#98a1b0] hover:text-white'
                    }`}
                  >
                    {THEME_STYLES[th].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#667085]">
                2. Billing (--provider)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['stripe', 'lemonsqueezy', 'paddle', 'creem'] as const).map((pr) => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => setProvider(pr)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono-tabular text-xs transition ${
                      provider === pr
                        ? 'bg-[#10b981] font-semibold text-[#052e16]'
                        : 'border border-[#232832] bg-[#0b0d10] text-[#98a1b0] hover:text-white'
                    }`}
                  >
                    {PROVIDER_META[pr].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#667085]">
                3. Stack (--stack)
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    ['ai-saas', 'ai-saas (9 modules)'],
                    ['saas', 'saas (7 modules)']
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStack(st)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 font-mono-tabular text-xs transition ${
                      stack === st
                        ? 'bg-[#10b981] font-semibold text-[#052e16]'
                        : 'border border-[#232832] bg-[#0b0d10] text-[#98a1b0] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5">
            <code className="overflow-x-auto font-mono-tabular text-xs text-[#6ee7b7]">$ {cliCmd}</code>
            <button
              type="button"
              onClick={copyCli}
              className="shrink-0 rounded-lg bg-[#10b981] px-3 py-1 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
            >
              {copied ? 'Copied!' : 'Copy CLI command'}
            </button>
          </div>
        </section>

        {/* Browser Frame Preview */}
        <section className={`mt-6 overflow-hidden rounded-2xl border shadow-2xl transition-colors ${t.frame}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/10 px-4 py-3">
            <div className="flex items-center gap-2 font-mono-tabular text-xs">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]/80" />
              <span className={`ml-2 ${t.subtle}`}>
                https://my-saas.app/{tab === 'landing' ? '' : tab === 'workspace' ? 'dashboard' : 'admin'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['landing', '1. Landing & Pricing'],
                  ['workspace', `2. AI Workspace (${credits} cr)`],
                  ['admin', `3. Founder Admin ($${totalRevenue})`]
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={tab === id ? t.accentBtn : t.ghostBtn}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {tab === 'landing' && (
              <div className="space-y-8">
                <div className="text-center">
                  <span className={t.pill}>
                    Theme: {THEME_STYLES[theme].label} · Billing: {PROVIDER_META[provider].label} · Magic Link + OAuth
                  </span>
                  <h2 className={`mt-4 text-3xl font-semibold sm:text-4xl ${t.heading}`}>Acme AI SaaS</h2>
                  <p className={`mx-auto mt-2 max-w-xl text-sm ${t.muted}`}>
                    Generated in one command with Better Auth, Drizzle Postgres, {PROVIDER_META[provider].label} HMAC webhooks, atomic AI credits, Markdown blog + RSS, and Founder Admin.
                  </p>
                </div>

                {/* Pricing Toggle + 3-column Pricing */}
                <div>
                  <div className="mb-4 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAnnual(false)}
                      className={!annual ? t.accentBtn : t.ghostBtn}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnnual(true)}
                      className={annual ? t.accentBtn : t.ghostBtn}
                    >
                      Yearly · Save 20%
                    </button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    <div className={`${t.card} flex flex-col justify-between`}>
                      <div>
                        <div className={`text-xs ${t.muted}`}>Starter</div>
                        <div className={`mt-1 text-2xl font-semibold ${t.heading}`}>$0</div>
                        <p className={`mt-2 text-xs ${t.muted}`}>25 free AI credits, Magic Link + Email/OAuth sign-in.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('workspace')}
                        className={`mt-5 w-full ${t.ghostBtn}`}
                      >
                        Open Workspace →
                      </button>
                    </div>

                    <div className={`${t.cardHi} flex flex-col justify-between`}>
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#10b981]">Pro</span>
                          <span className={t.pill}>Most Popular</span>
                        </div>
                        <div className={`mt-1 text-2xl font-semibold ${t.heading}`}>
                          {annual ? '$15/mo' : '$19/mo'}
                        </div>
                        <p className={`mt-2 text-xs ${t.muted}`}>
                          Recurring {PROVIDER_META[provider].label} subscription + 500 credits + customer portal.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => simulatePurchase('pro')}
                        className={`mt-5 w-full ${t.accentBtn}`}
                      >
                        Simulate {PROVIDER_META[provider].label} Checkout
                      </button>
                    </div>

                    <div className={`${t.card} flex flex-col justify-between`}>
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold ${t.heading}`}>Lifetime Pass</span>
                          <span className={t.pill}>One-Time</span>
                        </div>
                        <div className={`mt-1 text-2xl font-semibold ${t.heading}`}>$149</div>
                        <p className={`mt-2 text-xs ${t.muted}`}>
                          One-time payment (mode: payment) + 2,000 AI credits forever.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => simulatePurchase('lifetime')}
                        className={`mt-5 w-full ${t.ghostBtn}`}
                      >
                        Simulate One-Time Purchase
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Lead Capture */}
                <div className={`${t.card} mx-auto max-w-xl text-center`}>
                  <div className={`text-sm font-semibold ${t.heading}`}>Test Postgres Lead Capture (/api/leads)</div>
                  <p className={`mt-1 text-xs ${t.muted}`}>Submit an email and check Founder Admin → Leads CSV.</p>
                  <form onSubmit={captureLead} className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="email"
                      required
                      value={leadInput}
                      onChange={(e) => setLeadInput(e.target.value)}
                      placeholder="you@startup.com"
                      className={`flex-1 ${t.input}`}
                    />
                    <button type="submit" className={t.accentBtn}>
                      Join Early Access
                    </button>
                  </form>
                </div>
              </div>
            )}

            {tab === 'workspace' && (
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Left: Credits + Streaming AI */}
                <div className="space-y-4 lg:col-span-7">
                  <div className={t.card}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className={`text-xs uppercase tracking-wider ${t.subtle}`}>
                          Plan: <span className="font-semibold text-[#10b981]">{plan}</span> · Atomic Credit Ledger
                        </div>
                        <div className={`mt-1 font-mono-tabular text-2xl font-semibold ${t.heading}`}>
                          {credits} credits
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => simulatePurchase('credits')}
                          className={t.accentBtn}
                        >
                          Buy 500 Credits ($15)
                        </button>
                        <button
                          type="button"
                          onClick={() => setCredits(0)}
                          className={t.ghostBtn}
                        >
                          Test 402 Paywall
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 space-y-1.5 border-t border-current/10 pt-3 font-mono-tabular text-xs">
                      {txs.slice(0, 4).map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between">
                          <span className={t.muted}>{tx.reason}</span>
                          <span className={tx.delta >= 0 ? 'text-[#10b981]' : 'text-[#f59e0b]'}>
                            {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={t.card}>
                    <div className="flex items-center justify-between">
                      <h3 className={`text-sm font-semibold ${t.heading}`}>AI Streaming Playground (/api/ai/generate)</h3>
                      <span className={t.pill}>1 credit / run</span>
                    </div>
                    <form onSubmit={runAiStream} className="mt-3 space-y-3">
                      <textarea
                        rows={2}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className={`w-full ${t.input}`}
                      />
                      <button type="submit" disabled={aiBusy} className={t.accentBtn}>
                        {aiBusy ? 'Streaming…' : 'Generate (deduct 1 credit)'}
                      </button>
                    </form>
                    {aiError && <p className="mt-3 text-xs text-[#ef4444]">{aiError}</p>}
                    {aiOutput && (
                      <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-current/10 bg-black/30 p-3 font-mono-tabular text-xs leading-relaxed">
                        {aiOutput}
                      </pre>
                    )}
                  </div>
                </div>

                {/* Right: HMAC Webhook Inspector */}
                <div className="space-y-4 lg:col-span-5">
                  <div className={t.card}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-sm font-semibold ${t.heading}`}>
                        Signed Webhook Inspector
                      </h3>
                      <button
                        type="button"
                        disabled={webhooks.length === 0}
                        onClick={replayLastWebhook}
                        className={`${t.ghostBtn} disabled:opacity-40`}
                      >
                        Replay Duplicate
                      </button>
                    </div>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Click any Checkout button or Buy Credits to watch HMAC-SHA256 verification and idempotent DB sync.
                    </p>
                    {webhooks.length === 0 ? (
                      <div className={`mt-4 rounded-xl border border-dashed border-current/20 p-4 text-center text-xs ${t.subtle}`}>
                        No webhooks fired yet. Click &ldquo;Buy 500 Credits&rdquo; or upgrade on Tab 1.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {webhooks.slice(0, 2).map((wh) => (
                          <div key={wh.id} className="rounded-xl border border-current/10 bg-black/20 p-3 font-mono-tabular text-[11px]">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#10b981]">{wh.eventType}</span>
                              <span className={wh.duplicate ? 'text-[#f59e0b]' : 'text-[#10b981]'}>
                                {wh.duplicate ? 'duplicate: true' : 'HTTP 200 · persisted'}
                              </span>
                            </div>
                            <div className={`mt-1 truncate ${t.subtle}`}>
                              {wh.headerName}: {wh.headerValue.slice(0, 34)}…
                            </div>
                            <pre className="mt-2 max-h-32 overflow-auto text-[10px] opacity-80">{wh.payload}</pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'admin' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className={`text-lg font-semibold ${t.heading}`}>Founder Admin (/admin)</h3>
                    <p className={`text-xs ${t.muted}`}>Gated by role=&apos;admin&apos; or ADMIN_EMAILS env list.</p>
                  </div>
                  <button type="button" onClick={exportCsv} className={t.ghostBtn}>
                    Export Leads CSV
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Total Users', val: '12' },
                    { label: 'Active Paid', val: plan === 'free' ? '0' : '1' },
                    { label: 'Revenue (USD)', val: `$${totalRevenue.toFixed(2)}` },
                    { label: 'Captured Leads', val: String(leads.length) }
                  ].map((k) => (
                    <div key={k.label} className={t.card}>
                      <div className={`text-xs ${t.muted}`}>{k.label}</div>
                      <div className={`mt-1 font-mono-tabular text-2xl font-semibold ${t.heading}`}>{k.val}</div>
                    </div>
                  ))}
                </div>

                <div className={t.card}>
                  <div className={`text-xs font-semibold ${t.heading}`}>Grant Bonus Credits (/api/admin/credits)</div>
                  <form onSubmit={grantAdminCredits} className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="email"
                      value={grantEmail}
                      onChange={(e) => setGrantEmail(e.target.value)}
                      className={`flex-1 ${t.input}`}
                    />
                    <input
                      type="number"
                      min={1}
                      value={grantAmount}
                      onChange={(e) => setGrantAmount(e.target.value)}
                      className={`w-28 ${t.input}`}
                    />
                    <button type="submit" className={t.accentBtn}>
                      Grant Credits
                    </button>
                  </form>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className={t.card}>
                    <div className={`text-xs font-semibold ${t.heading}`}>Recent Leads ({leads.length})</div>
                    <div className="mt-3 space-y-2 text-xs">
                      {leads.map((l) => (
                        <div key={l.id} className="flex items-center justify-between rounded-lg border border-current/10 px-3 py-2">
                          <span>{l.email}</span>
                          <span className={t.subtle}>{l.source}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={t.card}>
                    <div className={`text-xs font-semibold ${t.heading}`}>Recent Orders ({orders.length})</div>
                    <div className="mt-3 space-y-2 text-xs">
                      {orders.length === 0 ? (
                        <p className={t.subtle}>Trigger a checkout on Tab 1 or Tab 2 to populate orders.</p>
                      ) : (
                        orders.map((o) => (
                          <div key={o.id} className="flex items-center justify-between rounded-lg border border-current/10 px-3 py-2">
                            <span>
                              {o.plan} · <span className={t.subtle}>{o.provider}</span>
                            </span>
                            <span className="font-mono-tabular text-[#10b981]">${o.amountUsd}.00</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#10b981]/50 bg-[#052e16] px-4 py-3 font-mono-tabular text-xs text-[#d1fae5] shadow-xl"
          >
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';

interface Competitor {
  slug: string;
  name: string;
  domain: string;
  auditScore: string;
  price: string;
  headline: string;
  summary: string;
  rows: { dim: string; okship: string; other: string }[];
  notes: string[];
}

export const COMPETITORS: Competitor[] = [
  {
    slug: 'shipfast',
    name: 'ShipFast',
    domain: 'shipfa.st',
    auditScore: '77/100 (Grade C)',
    price: '$199–$299 one-time',
    headline: 'okship vs ShipFast — Free MIT Agent-Native SaaS Stack vs $199 Boilerplate',
    summary:
      'ShipFast is a popular static Next.js boilerplate for humans copying code. okship is a free MIT-licensed CLI + MCP control plane where Claude Code, Codex, and Cursor scaffold a 9-module Next.js 16 AI SaaS in 1 command, deploy, audit to 100/100, and pause only at human approval gates.',
    rows: [
      { dim: 'Primary operator', okship: 'AI agents via CLI, MCP & SKILL.md (or humans via 1-command --stack)', other: 'Human developer manually cloning & editing docs' },
      { dim: 'Pricing & License', okship: '$0 (MIT open source, free during beta)', other: '$199 Starter / $249 All-in / $299 Bundle (closed repo)' },
      { dim: '1-Command Full Stack', okship: 'npx okship-hq/cli init my-app --stack ai-saas (9 modules wired)', other: 'Static monolithic starter repo (manual delete/edit)' },
      { dim: 'Auth', okship: 'Better Auth: Email/Password + Magic Links + GitHub/Google OAuth + signed serverless sessions', other: 'NextAuth / Supabase Auth (manual DB setup)' },
      { dim: 'Billing & MoR', okship: '4 providers: Stripe, Lemon Squeezy, Paddle & Creem (subs + one-time + HMAC simulator + auto credit grants)', other: 'Stripe or Lemon Squeezy' },
      { dim: 'AI SaaS Ready', okship: 'Atomic Postgres Credits ledger + OpenRouter/OpenAI SSE streaming + 402 paywall', other: 'Not included' },
      { dim: 'Founder Admin Panel', okship: 'Built-in /admin KPIs, orders, bonus credit grants & CSV leads export', other: 'Not included' },
      { dim: 'Blog & SEO Engine', okship: 'Markdown frontmatter blog + RSS 2.0 + per-post PNG OG cards + centralized config.ts & seo.ts', other: 'Static blog + config.js SEO helper' },
      { dim: 'Themes & Live Proof', okship: '3 themes (Obsidian, Alabaster, Terminal) + deployed live app (okship-showcase.vercel.app)', other: 'DaisyUI themes' },
      { dim: 'Infra Automation & Secret Safety', okship: 'okship db setup (Neon) + billing setup (Stripe) + localhost 127.0.0.1 keychain gate', other: 'Manual .env copy-paste' },
      { dim: 'Live Launch & AI Audit Score', okship: '100/100 (Grade A · 23/23): llms.txt, AI crawlers, JSON-LD, Markdown negotiation', other: '77/100 (Grade C · 18/23, no llms.txt, no Markdown negotiation, no /refund)' },
      { dim: 'MCP Registry / Agent Skills', okship: 'io.github.okship-hq/okship (5 remote tools + 11 local) + npx skills add okship-hq/okship', other: 'Not published' }
    ],
    notes: [
      'Live audit via https://okship.vyrakit.com/mcp: shipfa.st scored 77/100 (Grade C, 18/23) — failing sec.headers, ai.llms_txt (404), ai.markdown_negotiation, comp.refund (404), and perf.html_size (209.7 KB). Both okship.vyrakit.com and okship-showcase.vercel.app score 100/100 (Grade A).',
      'Choose ShipFast if you specifically want Marc Lou’s video course bundle or existing private Discord community.',
      'Choose okship if you build with Claude Code, Codex CLI, Cursor, Gemini CLI, or Antigravity and want a free MIT-licensed 9-module AI SaaS stack.'
    ]
  },
  {
    slug: 'makerkit',
    name: 'Makerkit',
    domain: 'makerkit.dev',
    auditScore: '84/100 (Grade B)',
    price: '$299–$649',
    headline: 'okship vs Makerkit — Lightweight Agent-Native Next.js 16 vs Multi-Package B2B SaaS Kit',
    summary:
      'Makerkit offers deep B2B multi-tenant team hierarchies at $299–$649. okship gives solo founders and AI coding agents a zero-cost MIT 9-module AI SaaS stack (Better Auth + Drizzle + 4 billing providers + AI credits + streaming) that scaffolds in seconds and passes 100/100 AI discoverability.',
    rows: [
      { dim: 'Price & License', okship: '$0 (MIT open source)', other: '$299 Pro / $649 Teams (commercial license)' },
      { dim: 'Primary workflow', okship: 'npx okship-hq/cli + MCP server + human approval gates', other: 'Private git clone for human engineering teams' },
      { dim: 'Database & Auth', okship: 'Drizzle ORM (Neon Postgres) + Better Auth (Magic Links, OAuth, Email)', other: 'Supabase / Drizzle / Prisma variants' },
      { dim: 'AI Credits & Streaming', okship: 'Built-in atomic SQL credits + OpenRouter/OpenAI SSE streaming + 402 paywall', other: 'Requires custom integration or paid add-ons' },
      { dim: 'Billing Providers', okship: 'Stripe, Lemon Squeezy, Paddle & Creem + local HMAC webhook simulator', other: 'Stripe & Lemon Squeezy' },
      { dim: 'Live Launch & AI Audit', okship: '100/100 (Grade A · 25/25 AI Discovery)', other: '84/100 (Grade B · missing Accept: text/markdown & /refund)' }
    ],
    notes: [
      'Choose Makerkit if you need complex enterprise B2B multi-org role hierarchies and Supabase RLS policies out of the box.',
      'Choose okship if you want a fast, inspectable Next.js 16 + Drizzle + Better Auth AI SaaS starter that AI coding agents operate natively for $0.'
    ]
  },
  {
    slug: 'supastarter',
    name: 'supastarter',
    domain: 'supastarter.dev',
    auditScore: '76/100 (Grade C)',
    price: '$299–$349',
    headline: 'okship vs supastarter — Free MIT AI SaaS Control Plane vs $299 Boilerplate',
    summary:
      'supastarter provides polished Next.js and Nuxt SaaS templates with i18n. okship focuses on agent-driven shipping: 1-command Next.js 16 AI SaaS scaffolding, built-in atomic AI credits, 4 MoR/payment providers, and deterministic 100-point launch & AI discoverability audits.',
    rows: [
      { dim: 'Cost', okship: '$0 (MIT open source)', other: '$299–$349 one-time' },
      { dim: 'AI Agent Integration', okship: 'Official MCP Registry (io.github.okship-hq/okship) + SKILL.md + --json CLI', other: 'Standard codebase clone' },
      { dim: 'AI Monetization', okship: 'Atomic Postgres credits + auto webhook credit top-ups + OpenRouter streaming', other: 'Bring your own credit ledger' },
      { dim: 'Billing & MoR', okship: 'Stripe, Lemon Squeezy, Paddle, Creem', other: 'Stripe, Lemon Squeezy, Chargebee, Creem' },
      { dim: 'Live AI Discoverability Score', okship: '100/100 (Grade A · 23/23 checks)', other: '76/100 (Grade C · missing /llms.txt, JSON-LD & Markdown negotiation)' }
    ],
    notes: [
      'Choose supastarter if you specifically want Nuxt/Vue support or pre-wired multi-language i18n.',
      'Choose okship if you build on Next.js 16 with AI agents and want MIT freedom, built-in AI credits, and 25/25 AI discoverability.'
    ]
  },
  {
    slug: 'shipany',
    name: 'ShipAny',
    domain: 'shipany.ai',
    auditScore: '78/100 (Grade C)',
    price: '$199–$299',
    headline: 'okship vs ShipAny — Open CLI & Human Gates vs Paid AI Templates',
    summary:
      'ShipAny sells pre-styled AI SaaS templates with CMS blocks. okship is an open-source MIT CLI + MCP control plane so your AI agent composes only the modules your product needs, wires atomic AI credits and 4 billing providers, and never leaks secrets into chat.',
    rows: [
      { dim: 'Primary operator', okship: 'AI agents (CLI + stdio/remote MCP + SKILL.md) & humans', other: 'Human configuring paid template' },
      { dim: 'Cost to start', okship: '$0 (MIT open source)', other: '$199–$299 per license tier' },
      { dim: 'Secret & Approval Safety', okship: 'RFC 8628 device auth, localhost 127.0.0.1 keychain gate, receipts', other: 'Manual .env configuration' },
      { dim: 'Multi-provider billing', okship: 'Stripe, Lemon Squeezy, Paddle & Creem + HMAC webhook simulator', other: 'Stripe & Creem templates' },
      { dim: 'Live AI Discoverability Score', okship: '100/100 (Grade A · 25/25 AI Discovery)', other: '78/100 (Grade C · missing /llms.txt & Markdown negotiation)' }
    ],
    notes: [
      'Choose ShipAny if you prefer multiple pre-skinned landing themes with built-in CMS tables.',
      'Choose okship if you want an inspectable MIT-licensed CLI/MCP stack that ships at 100/100 audit score out of the box.'
    ]
  },
  {
    slug: 'open-saas',
    name: 'Open SaaS',
    domain: 'opensaas.sh',
    auditScore: '81/100 (Grade B)',
    price: 'Free (Wasp DSL)',
    headline: 'okship vs Open SaaS (Wasp) — Pure Next.js 16 App Router vs Custom Wasp Compiler',
    summary:
      'Open SaaS is an awesome free starter, but requires adopting the custom Wasp DSL/compiler and separate React/Node split. okship generates pure, idiomatic Next.js 16 App Router + TypeScript + Drizzle + Better Auth code you deploy straight to Vercel with zero lock-in.',
    rows: [
      { dim: 'Framework Lock-in', okship: 'Zero lock-in: pure Next.js 16 App Router + Drizzle + Better Auth', other: 'Requires custom .wasp DSL & Wasp compiler' },
      { dim: 'License & Price', okship: 'MIT open source ($0)', other: 'MIT open source ($0)' },
      { dim: 'Deployment', okship: 'Standard 1-click Vercel / Node / Docker', other: 'Separate Wasp backend + static frontend deploy' },
      { dim: 'Billing Providers', okship: 'Stripe, Lemon Squeezy, Paddle & Creem', other: 'Stripe, Lemon Squeezy & Polar' },
      { dim: 'Agent MCP & Launch Audit', okship: 'Built-in stdio + remote MCP server + 100-pt deterministic audit', other: 'Not included (opensaas.sh scores 81/100 Grade B)' }
    ],
    notes: [
      'Choose Open SaaS if you enjoy Wasp’s full-stack DSL and Fly.io/Railway split-server architecture.',
      'Choose okship if you want pure Next.js 16 App Router code that every AI coding agent and Vercel deployment understands natively.'
    ]
  },
  {
    slug: 'shipped',
    name: 'Shipped.club',
    domain: 'shipped.club',
    auditScore: '69/100 (Grade D)',
    price: '$197–$297',
    headline: 'okship vs Shipped.club — Free MIT Next.js 16 AI SaaS Stack vs Paid Starter',
    summary:
      'Shipped.club is a paid Next.js SaaS boilerplate for indie founders. okship provides all 9 production SaaS modules (Auth, DB, 4 Billing providers, Email, Waitlist, Blog+RSS+OG, AI Credits, Streaming AI, Admin) for $0 under MIT, plus an agent-native CLI and MCP server.',
    rows: [
      { dim: 'Price', okship: '$0 (MIT open source)', other: '$197–$297 one-time' },
      { dim: 'AI Credits & Streaming', okship: 'Included (atomic SQL credits + OpenRouter/OpenAI SSE + 402 paywall)', other: 'Basic starter prompts / manual wiring' },
      { dim: 'Webhook Testing', okship: 'okship billing simulate --provider stripe|lemonsqueezy|paddle|creem', other: 'Manual provider CLI setup' },
      { dim: 'Live Launch & AI Audit Score', okship: '100/100 (Grade A · 23/23 checks)', other: '69/100 (Grade D · missing /llms.txt, JSON-LD & security headers)' }
    ],
    notes: [
      'Live audit: shipped.club scored 69/100 (Grade D) on okship’s deterministic launch & AI discoverability rubric.',
      'With okship, `npx okship-hq/cli init my-app --stack ai-saas` generates a 100/100 Grade A production app in seconds.'
    ]
  },
  {
    slug: 'create-t3-app',
    name: 'Create T3 App',
    domain: 'create.t3.gg',
    auditScore: '60/100 (Grade D)',
    price: 'Free CLI scaffold',
    headline: 'okship vs Create T3 App — Complete Monetized AI SaaS vs Bare Framework Plumbing',
    summary:
      'Create T3 App scaffolds clean TypeScript plumbing (Next.js + tRPC + Drizzle/Prisma), leaving billing, webhooks, credits, streaming AI, legal compliance, blog, admin, and AI discoverability entirely up to you. okship wires the entire revenue-ready SaaS business layer in 1 command.',
    rows: [
      { dim: 'What gets generated', okship: 'Full revenue-ready SaaS: Auth, Billing (4 providers), Credits, AI stream, Blog, Admin, Legal, SEO/GEO', other: 'Framework skeleton only (Next.js + tRPC + ORM + bare Auth)' },
      { dim: 'Billing & Webhooks', okship: 'Stripe, Lemon Squeezy, Paddle & Creem + idempotent webhooks + credit auto-topup', other: 'None (build from scratch)' },
      { dim: 'MoR Legal & AI Discovery', okship: '/privacy, /terms, /refund, /llms.txt, Markdown negotiation, JSON-LD pre-wired (100/100)', other: 'None (create.t3.gg scores 60/100 Grade D)' },
      { dim: 'Agent Control Plane', okship: 'Structured --json CLI, human approval gates, stdio + remote MCP', other: 'Interactive human-only CLI prompt' }
    ],
    notes: [
      'Choose Create T3 App if you strictly want tRPC plumbing and prefer building your own auth UI, billing, and business logic from zero.',
      'Choose okship when you want to go from empty folder to monetized, audit-passing AI SaaS in a single afternoon.'
    ]
  }
];

export function generateStaticParams() {
  return COMPETITORS.map((c) => ({ competitor: c.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ competitor: string }>;
}): Promise<Metadata> {
  const { competitor } = await props.params;
  const comp = COMPETITORS.find((c) => c.slug === competitor);
  if (!comp) return {};
  return {
    title: comp.headline,
    description: comp.summary,
    alternates: { canonical: `https://okship.vyrakit.com/vs/${comp.slug}` }
  };
}

export default async function ComparePage(props: {
  params: Promise<{ competitor: string }>;
}) {
  const { competitor } = await props.params;
  const comp = COMPETITORS.find((c) => c.slug === competitor);
  if (!comp) notFound();

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="mb-3 flex flex-wrap items-center gap-3 font-mono-tabular text-xs text-[#10b981]">
          <span>● COMPARISON · okship vs {comp.name}</span>
          <Link
            href={`/report/${comp.domain}`}
            className="rounded-full border border-[#232832] bg-[#111419] px-2.5 py-0.5 text-[#98a1b0] hover:border-[#10b981] hover:text-white"
          >
            {comp.domain} live audit: {comp.auditScore} →
          </Link>
        </div>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">{comp.headline}</h1>
        <p className="mt-3 text-base leading-relaxed text-[#98a1b0]">{comp.summary}</p>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-[#232832] bg-[#111419]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#232832] font-mono-tabular text-xs text-[#98a1b0]">
              <tr>
                <th className="px-5 py-3">Dimension</th>
                <th className="px-5 py-3 text-[#10b981]">okship (MIT · $0)</th>
                <th className="px-5 py-3">{comp.name} ({comp.price})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1d222c] text-[#d4d4d8]">
              {comp.rows.map((r) => (
                <tr key={r.dim}>
                  <td className="px-5 py-3 font-medium text-white">{r.dim}</td>
                  <td className="px-5 py-3 text-white">{r.okship}</td>
                  <td className="px-5 py-3 text-[#98a1b0]">{r.other}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-8 space-y-2 rounded-2xl border border-[#232832] bg-[#111419] p-6 text-sm text-[#d4d4d8]">
          {comp.notes.map((n) => (
            <li key={n} className="flex gap-2">
              <span className="text-[#10b981]">•</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="https://okship-showcase.vercel.app"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399]"
          >
            Open Live 100/100 Generated App ↗
          </a>
          <Link href={`/report/${comp.domain}`} className="rounded-xl border border-[#2e3440] px-5 py-2.5 text-sm text-white hover:border-[#10b981]">
            Inspect {comp.name} Audit Report
          </Link>
          <Link href="/demo" className="rounded-xl border border-[#2e3440] px-5 py-2.5 text-sm text-[#98a1b0] hover:text-white">
            Interactive Stack Playground
          </Link>
        </div>

        {/* All Comparisons Nav */}
        <div className="mt-10 border-t border-[#1d222c] pt-6">
          <div className="font-mono-tabular text-xs text-[#667085]">MORE BOILERPLATE COMPARISONS</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {COMPETITORS.filter((c) => c.slug !== comp.slug).map((c) => (
              <Link
                key={c.slug}
                href={`/vs/${c.slug}`}
                className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white"
              >
                okship vs {c.name} ({c.auditScore.split(' ')[0]})
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

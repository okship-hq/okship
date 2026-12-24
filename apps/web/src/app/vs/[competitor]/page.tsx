import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';

interface Competitor {
  slug: string;
  name: string;
  price: string;
  headline: string;
  summary: string;
  rows: { dim: string; okship: string; other: string }[];
  notes: string[];
}

const COMPETITORS: Competitor[] = [
  {
    slug: 'shipfast',
    name: 'ShipFast',
    price: '$199–$299 one-time',
    headline: 'okship vs ShipFast — Built for AI Coding Agents',
    summary:
      'ShipFast is a great static Next.js boilerplate for humans copying code. okship is an agent-native CLI + MCP control plane where Claude Code, Codex, and Cursor scaffold, add modules, deploy, audit, and pause only at human approval gates.',
    rows: [
      { dim: 'Primary operator', okship: 'AI agents via CLI, MCP & SKILL.md', other: 'Human developer reading docs' },
      { dim: 'Pricing', okship: 'Free during beta (MIT core)', other: '$199 Starter / $249 All-in / $299 Bundle' },
      { dim: 'Architecture', okship: 'Modular okship add (ui, db, auth, billing, email, blog)', other: 'Static monolithic starter repo' },
      { dim: 'Secret safety', okship: 'Localhost 127.0.0.1 gate → OS keychain (zero leaks)', other: 'Manual .env copy-paste' },
      { dim: 'AI discoverability', okship: 'llms.txt, AI crawlers, JSON-LD, Accept: text/markdown', other: 'No /llms.txt or Markdown negotiation (live-tested 2026-12-24)' },
      { dim: 'Live okship audit score', okship: '100/100 (Grade A · 23/23 checks)', other: '77/100 (Grade C · 18/23 checks)' },
      { dim: 'Launch verification', okship: '100-pt deterministic audit + --fix + README badge', other: 'None built in' },
      { dim: 'MCP Registry / Skills', okship: 'io.github.okship-hq/okship + npx skills add okship-hq/okship', other: 'Not published' }
    ],
    notes: [
      'Live audit via https://okship.vyrakit.com/mcp on 2026-12-24: shipfa.st scored 77/100 (Grade C, 18/23) — failing sec.headers (0/3), ai.llms_txt (404), ai.markdown_negotiation (returned text/html), comp.refund (404), and perf.html_size (209.7 KB). okship.vyrakit.com scored 100/100 (Grade A, 23/23).',
      'Choose ShipFast if you specifically want Marc Lou’s video course bundle or existing Discord community.',
      'Choose okship if you build with Claude Code, Codex CLI, Cursor, Gemini CLI, or Antigravity and want free modular shipping with human approval gates.'
    ]
  },
  {
    slug: 'shipany',
    name: 'ShipAny',
    price: 'Paid templates',
    headline: 'okship vs ShipAny — Open CLI & Human Gates vs Paid Templates',
    summary:
      'ShipAny ships comprehensive paid AI SaaS templates with RBAC and CMS blocks. okship takes an open-core CLI + MCP approach so your AI agent composes only what your project needs and pauses securely for auth and approvals.',
    rows: [
      { dim: 'Primary operator', okship: 'AI agents (CLI + stdio/remote MCP + SKILL.md)', other: 'Human configuring template' },
      { dim: 'Cost to start', okship: '$0 (MIT free beta)', other: 'Paid per template / pass' },
      { dim: 'Approval workflow', okship: 'RFC 8628 device auth, local/cloud gates, receipts', other: 'Manual dashboard setup' },
      { dim: 'Multi-provider billing', okship: 'okship add billing --provider stripe|paddle|creem', other: 'Built into paid templates' },
      { dim: 'AI discovery audit', okship: 'Deterministic 100-pt scorer + remote MCP audit_url', other: 'Not built in' }
    ],
    notes: [
      'Choose ShipAny if you want a pre-styled multi-template AI wrapper with built-in CMS and admin dashboard out of the box.',
      'Choose okship if you want an agent-native, inspectable CLI/MCP workflow that never puts secrets into AI chat.'
    ]
  }
];

export function generateStaticParams() {
  return COMPETITORS.map((c) => ({ competitor: c.slug }));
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
        <div className="mb-3 font-mono-tabular text-xs text-[#10b981]">
          ● COMPARISON · okship vs {comp.name}
        </div>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">{comp.headline}</h1>
        <p className="mt-3 text-base leading-relaxed text-[#98a1b0]">{comp.summary}</p>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-[#232832] bg-[#111419]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#232832] font-mono-tabular text-xs text-[#98a1b0]">
              <tr>
                <th className="px-5 py-3">Dimension</th>
                <th className="px-5 py-3 text-[#10b981]">okship</th>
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
          <Link href="/" className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16]">
            Try okship free
          </Link>
          <Link href="/audit" className="rounded-xl border border-[#2e3440] px-5 py-2.5 text-sm text-white">
            Run free URL audit
          </Link>
        </div>
      </main>
    </div>
  );
}

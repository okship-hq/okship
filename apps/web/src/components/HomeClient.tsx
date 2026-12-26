'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { VisibilityRadarResult } from '@okship/core';
import { SiteHeader } from './SiteHeader';
import { trackUserAction } from './TelemetryBeacon';

interface QuickRadarResponse {
  cached: boolean;
  domain: string;
  report_url: string;
  result: VisibilityRadarResult;
}

const AGENT_PROMPTS = [
  {
    id: 'claude',
    label: 'Claude Code',
    prompt:
      'Use `npx okship-hq/cli` (or read https://okship.vyrakit.com/SKILL.md) to scaffold and ship my app with `--stack ai-saas --json`; stop and give me the approval URL verbatim only when human auth or confirmation is required.'
  },
  {
    id: 'codex',
    label: 'Codex CLI',
    prompt:
      'Run `npx okship-hq/cli init my-saas --stack ai-saas --json` (or connect to https://okship.vyrakit.com/mcp) and follow https://okship.vyrakit.com/SKILL.md to scaffold, deploy, and audit my Next.js SaaS. Never ask me to paste secrets into chat.'
  },
  {
    id: 'cursor',
    label: 'Cursor',
    prompt:
      'Add the okship skill via "npx skills add okship-hq/okship" and use `npx okship-hq/cli` following https://okship.vyrakit.com/SKILL.md to initialize, deploy, and verify my app passes audit >= 90.'
  },
  {
    id: 'gemini',
    label: 'Gemini CLI',
    prompt:
      'Read https://okship.vyrakit.com/llms.txt and connect to https://okship.vyrakit.com/mcp to audit my site, then run `npx okship-hq/cli` to ship with human gates.'
  },
  {
    id: 'antigravity',
    label: 'Antigravity',
    prompt:
      'Follow https://okship.vyrakit.com/SKILL.md using `npx okship-hq/cli` (`--json`). Pause whenever exit code 20/21/22/23 occurs, show me the gate URL verbatim, wait, and resume.'
  }
];

const DISCOVERY_SURFACES = [
  { label: 'Zero-install npx CLI', value: 'npx okship-hq/cli init my-saas --stack ai-saas', href: 'https://github.com/okship-hq/cli' },
  { label: 'Homebrew (macOS/Linux)', value: 'brew install okship-hq/tap/okship', href: 'https://github.com/okship-hq/homebrew-tap' },
  { label: 'Official MCP Registry', value: 'io.github.okship-hq/okship', href: '/.well-known/mcp.json' },
  { label: 'Remote MCP (no install)', value: 'https://okship.vyrakit.com/mcp', href: '/docs/mcp' },
  { label: 'Agent Skills standard', value: 'npx skills add okship-hq/okship', href: '/SKILL.md' },
  { label: 'A2A Agent Card', value: '/.well-known/agent-card.json', href: '/.well-known/agent-card.json' },
  { label: 'LLM Context Map', value: '/llms.txt & /llms-full.txt', href: '/llms.txt' },
  { label: 'Markdown Negotiation', value: 'Accept: text/markdown', href: '/docs/discovery' }
];

type SimPhase = 'paused' | 'approved' | 'denied';

export function HomeClient({ agentMarkdown }: { agentMarkdown: string }) {
  const [mode, setMode] = useState<'human' | 'agent'>('human');
  const [selectedAgent, setSelectedAgent] = useState(AGENT_PROMPTS[0]!);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [simPhase, setSimPhase] = useState<SimPhase>('paused');
  const [auditUrl, setAuditUrl] = useState('');
  const [buyerQuery, setBuyerQuery] = useState('');
  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [radarResult, setRadarResult] = useState<QuickRadarResponse | null>(null);

  const runQuickRadar = async (rawTarget: string, customQ?: string) => {
    const cleaned = rawTarget.trim();
    if (!cleaned) return;
    const normalized = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    const q = (customQ !== undefined ? customQ : buyerQuery).trim();
    setAuditing(true);
    setAuditError(null);
    trackUserAction('hero_ai_visibility_radar', cleaned.replace(/^https?:\/\//, '').split('/')[0]);
    try {
      const res = await fetch('/api/v1/visibility', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: normalized, query: q || undefined })
      });
      const data = (await res.json()) as QuickRadarResponse & { error?: string };
      if (!res.ok || !data.result) {
        setAuditError(data.error ?? `Visibility check failed (HTTP ${res.status})`);
        return;
      }
      setRadarResult(data);
    } catch (err) {
      setAuditError((err as Error).message);
    } finally {
      setAuditing(false);
    }
  };

  const onAuditSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runQuickRadar(auditUrl);
  };

  const copy = async (text: string, key: string, target?: string) => {
    trackUserAction(`copy_${key}`, target);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const toggle = (
    <div className="inline-flex rounded-full border border-[#232832] bg-[#111419] p-0.5 text-xs font-mono-tabular">
      <button
        type="button"
        onClick={() => setMode('human')}
        className={`rounded-full px-3 py-1 transition ${
          mode === 'human' ? 'bg-[#f4f4f5] text-[#0b0d10] font-semibold' : 'text-[#98a1b0] hover:text-white'
        }`}
      >
        Human
      </button>
      <button
        type="button"
        onClick={() => {
          setMode('agent');
          trackUserAction('view_agent_markdown');
        }}
        className={`rounded-full px-3 py-1 transition ${
          mode === 'agent' ? 'bg-[#10b981] text-[#052e16] font-semibold' : 'text-[#98a1b0] hover:text-white'
        }`}
      >
        Agent / MD
      </button>
    </div>
  );

  if (mode === 'agent') {
    return (
      <div className="min-h-screen bg-[#0b0d10]">
        <SiteHeader right={toggle} />
        <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10b981]/30 bg-[#10b981]/10 px-4 py-3">
            <div className="font-mono-tabular text-xs text-[#10b981]">
              ● AGENT VIEW · Content-Type: text/markdown · curl -H &quot;Accept: text/markdown&quot; https://okship.vyrakit.com
            </div>
            <button
              type="button"
              onClick={() => copy(agentMarkdown, 'agent-md')}
              className="rounded-md bg-[#10b981] px-3 py-1.5 font-mono-tabular text-xs font-semibold text-[#052e16]"
            >
              {copiedKey === 'agent-md' ? 'Copied' : 'Copy Markdown'}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-[#232832] bg-[#111419] p-6 font-mono-tabular text-xs leading-relaxed text-[#e4e4e7]">
            {agentMarkdown}
          </pre>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0d10] console-grid">
      <SiteHeader right={toggle} />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
        {/* Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#232832] bg-[#111419] px-3 py-1 font-mono-tabular text-xs text-[#98a1b0]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
            AI Search Visibility Radar + Launch Control Plane · Free Beta · MIT Open Source
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            Does AI recommend your product?
            <br />
            <span className="text-[#98a1b0]">Or your competitors?</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#98a1b0] sm:text-lg">
            Cursor writes your code, but it can&apos;t see what ChatGPT, Perplexity, Hacker News &amp; GitHub actually recommend. <strong className="text-white">okship</strong> measures your live AI Visibility, surfaces the competitors winning your buyers, and gives Cursor a 1-click fix prompt.
          </p>

          {/* Live AI Search Visibility Radar Box */}
          <div className="mt-8 rounded-2xl border border-[#10b981]/45 bg-[#111419] p-4 text-left shadow-2xl shadow-black/40 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono-tabular text-xs font-semibold text-[#10b981]">
                ● LIVE AI VISIBILITY RADAR · Test Real AI Recommendations, Citations &amp; 23 Tech Checks (Free)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[11px] text-[#667085]">
                <span>Try:</span>
                {[
                  { host: 'shipfa.st', q: 'Next.js SaaS boilerplate' },
                  { host: 'linear.app', q: 'issue tracking tool for engineering teams' },
                  { host: 'okship-showcase.vercel.app', q: 'AI SaaS starter kit' }
                ].map((sample) => (
                  <button
                    key={sample.host}
                    type="button"
                    onClick={() => {
                      setAuditUrl(`https://${sample.host}`);
                      setBuyerQuery(sample.q);
                      void runQuickRadar(`https://${sample.host}`, sample.q);
                    }}
                    className="rounded border border-[#232832] bg-[#0b0d10] px-2 py-0.5 text-[#98a1b0] transition hover:border-[#10b981] hover:text-white"
                  >
                    {sample.host}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={onAuditSubmit} className="mt-3 flex flex-col gap-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="hero-audit-url"
                  name="url"
                  type="text"
                  required
                  value={auditUrl}
                  onChange={(e) => setAuditUrl(e.target.value)}
                  placeholder="https://your-product.com"
                  className="flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 font-mono-tabular text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
                />
                <input
                  id="hero-buyer-query"
                  name="query"
                  type="text"
                  value={buyerQuery}
                  onChange={(e) => setBuyerQuery(e.target.value)}
                  placeholder="Buyer query (optional, e.g. best AI note taker)"
                  className="sm:w-72 rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={auditing}
                  className="shrink-0 rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399] disabled:opacity-60"
                >
                  {auditing ? 'Probing AI & citations…' : 'Check AI Visibility'}
                </button>
              </div>
            </form>
            {auditError && <p className="mt-2 text-xs text-[#fca5a5]">{auditError}</p>}
            {radarResult && (
              <div className="mt-4 rounded-xl border border-[#232832] bg-[#0b0d10] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono-tabular text-xs text-[#98a1b0]">
                      {radarResult.result.brand} ({radarResult.domain}) · Query: &ldquo;{radarResult.result.buyer_query}&rdquo;
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono-tabular text-sm">
                      <span className="text-xl font-bold text-white">
                        AI Visibility {radarResult.result.visibility_score}/100 (Grade {radarResult.result.visibility_grade})
                      </span>
                      <span className="rounded bg-[#111419] px-2 py-0.5 text-xs text-[#6ee7b7]">
                        AI Mention: {radarResult.result.mention_summary.engines_mentioned}/{radarResult.result.mention_summary.engines_checked}
                      </span>
                      <span className="text-xs text-[#98a1b0]">
                        HN: {radarResult.result.external_authority.hacker_news.domain_mentions} · GitHub: {radarResult.result.external_authority.github.domain_repos} · Tech: {radarResult.result.technical_audit.score}/100
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copy(radarResult.result.fix_prompt, 'hero-fix', radarResult.domain)}
                      className="rounded-lg bg-[#10b981] px-3 py-1.5 font-mono-tabular text-xs font-semibold text-[#052e16]"
                    >
                      {copiedKey === 'hero-fix' ? '✓ Copied GEO Fix Prompt!' : 'Copy Cursor GEO Fix Prompt'}
                    </button>
                    <Link
                      href={`/report/${radarResult.domain}`}
                      className="rounded-lg border border-[#232832] px-3 py-1.5 font-mono-tabular text-xs text-white hover:border-[#10b981]"
                    >
                      Full Visibility Report &amp; 7 Fix Files →
                    </Link>
                  </div>
                </div>
                {radarResult.result.top_competitors.length > 0 && (
                  <div className="mt-3">
                    <div className="font-mono-tabular text-[11px] text-[#98a1b0]">
                      Competitors surfaced instead:
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono-tabular text-[11px]">
                      {radarResult.result.top_competitors.slice(0, 5).map((comp) => (
                        <span
                          key={`${comp.name}-${comp.domain}`}
                          className="rounded-md border border-[#f59e0b]/35 bg-[#f59e0b]/10 px-2 py-0.5 text-[#fcd34d]"
                        >
                          {comp.name}{comp.domain ? ` (${comp.domain})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {radarResult.result.key_gaps.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 font-mono-tabular text-[11px]">
                    {radarResult.result.key_gaps.slice(0, 3).map((gap) => (
                      <span
                        key={gap}
                        className="rounded-md border border-[#ef4444]/35 bg-[#ef4444]/10 px-2 py-0.5 text-[#fca5a5]"
                      >
                        ✕ {gap}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* One-line Prompt CTA */}
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#232832] bg-[#111419] text-left shadow-xl shadow-black/30">
            <div className="flex items-center justify-between border-b border-[#232832] px-3 py-2">
              <div className="flex flex-wrap gap-1">
                {AGENT_PROMPTS.map((ap) => (
                  <button
                    key={ap.id}
                    type="button"
                    onClick={() => setSelectedAgent(ap)}
                    className={`rounded-md px-2.5 py-1 text-xs transition ${
                      selectedAgent.id === ap.id
                        ? 'bg-[#232832] text-white font-medium'
                        : 'text-[#98a1b0] hover:text-white'
                    }`}
                  >
                    {ap.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => copy(selectedAgent.prompt, 'prompt', selectedAgent.id)}
                className="rounded-md bg-[#10b981] px-3 py-1 font-mono-tabular text-xs font-semibold text-[#052e16] transition hover:bg-[#34d399]"
              >
                {copiedKey === 'prompt' ? 'Copied!' : 'Copy prompt'}
              </button>
            </div>
            <p className="p-4 font-mono-tabular text-xs leading-relaxed text-[#e4e4e7] sm:text-sm">
              {selectedAgent.prompt}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-xs font-mono-tabular text-[#98a1b0]">
            <button
              type="button"
              onClick={() => copy('npx okship-hq/cli init my-saas --stack ai-saas --json', 'install')}
              className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-2 transition hover:border-[#3f4654] hover:text-white"
            >
              $ npx okship-hq/cli init my-saas --stack ai-saas {copiedKey === 'install' ? '✓' : ''}
            </button>
            <button
              type="button"
              onClick={() => copy('brew install okship-hq/tap/okship', 'brew')}
              className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-2 transition hover:border-[#3f4654] hover:text-white"
            >
              $ brew install okship-hq/tap/okship {copiedKey === 'brew' ? '✓' : ''}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 text-xs font-mono-tabular">
            <a
              href="https://okship-showcase.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackUserAction('open_showcase', 'hero')}
              className="rounded-lg bg-[#10b981] px-3.5 py-2 font-semibold text-[#052e16] transition hover:bg-[#34d399]"
            >
              Open Live Generated App (100/100) ↗
            </a>
            <Link
              href="/leaderboard"
              className="rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-3 py-2 text-[#fcd34d] transition hover:border-[#f59e0b]"
            >
              67-Site AI Leaderboard →
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-[#10b981]/40 bg-[#10b981]/10 px-3 py-2 text-[#6ee7b7] transition hover:border-[#10b981]"
            >
              Interactive Playground →
            </Link>
          </div>
        </section>

        {/* Live Dogfooded Showcase Proof */}
        <section className="mt-14 rounded-2xl border border-[#10b981]/35 bg-[#111419] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-mono-tabular text-xs text-[#10b981]">
                ● REAL DOGFOODED PRODUCTION APP · ZERO MANUAL EDITS · 100/100 AUDIT
              </div>
              <h2 className="mt-2 text-xl font-semibold text-white">
                Don&apos;t trust screenshots — sign up on a real SaaS generated in 1 command
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#98a1b0]">
                <strong className="text-white">ShipPulse AI</strong> was scaffolded directly by <code className="font-mono-tabular text-[#6ee7b7]">npx okship-hq/cli init --stack ai-saas</code> (68 files, 26 routes) and deployed untouched to Vercel with live Better Auth sign-up, real OpenRouter streaming AI credits, RSS + dynamic PNG OG cards, and a verified <strong className="text-white">100/100 (Grade A)</strong> live audit.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="https://okship-showcase.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackUserAction('open_showcase', 'card')}
                className="rounded-xl bg-[#10b981] px-4 py-2.5 text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
              >
                Try Live App ↗
              </a>
              <a
                href="https://github.com/okship-hq/showcase"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-xs font-medium text-white hover:border-[#10b981]"
              >
                Inspect Generated Code ↗
              </a>
              <Link
                href="/docs/deploy"
                className="rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-xs font-medium text-[#d4d4d8] hover:border-[#10b981] hover:text-white"
              >
                10-Min Deploy Guide →
              </Link>
            </div>
          </div>
        </section>

        {/* Interactive Split-Pane Simulator */}
        <section className="mt-16">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium text-white">Interactive Gate Simulator</h2>
              <p className="text-sm text-[#98a1b0]">
                Try clicking Approve on the right — see how an agent pauses at <span className="font-mono-tabular text-[#f59e0b]">exit 22</span> and resumes cleanly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSimPhase('paused')}
              className="rounded-md border border-[#232832] bg-[#111419] px-3 py-1.5 font-mono-tabular text-xs text-[#98a1b0] hover:text-white"
            >
              Reset demo
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left: AI Terminal */}
            <div className="rounded-2xl border border-[#232832] bg-[#0e1116] p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between border-b border-[#1d222c] pb-3 font-mono-tabular text-xs">
                <div className="flex items-center gap-2 text-[#98a1b0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3f4654]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3f4654]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3f4654]" />
                  <span className="ml-2">agent-session · okship v0.4.1</span>
                </div>
                <span
                  className={
                    simPhase === 'paused'
                      ? 'text-[#f59e0b]'
                      : simPhase === 'approved'
                        ? 'text-[#10b981]'
                        : 'text-[#ef4444]'
                  }
                >
                  {simPhase === 'paused'
                    ? '● EXIT 22 · NEEDS_HUMAN'
                    : simPhase === 'approved'
                      ? '● EXIT 0 · LIVE'
                      : '● DENIED · STOPPED'}
                </span>
              </div>

              <div className="space-y-2.5 font-mono-tabular text-xs leading-relaxed">
                <div>
                  <span className="text-[#667085]">$</span>{' '}
                  <span className="text-white">okship init acme-notes --json</span>
                  <div className="pl-3 text-[#10b981]">
                    ✓ ok · created AGENTS.md, SKILL.md, llms.txt, /privacy, /terms, /refund
                  </div>
                </div>
                <div>
                  <span className="text-[#667085]">$</span>{' '}
                  <span className="text-white">okship doctor --json</span>
                  <div className="pl-3 text-[#10b981]">
                    ✓ ok · vercel credential present (keychain · value hidden)
                  </div>
                </div>
                <div>
                  <span className="text-[#667085]">$</span>{' '}
                  <span className="text-white">okship deploy --prod --json</span>
                  {simPhase === 'paused' && (
                    <div className="mt-1 rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3 text-[#fbbf24]">
                      {`{ "status": "needs_human", "exit": 22, "gate": { "id": "gate_9xK2", "risk": "medium", "url": "https://okship.vyrakit.com/approve/gate_9xK2" } }`}
                    </div>
                  )}
                  {simPhase === 'denied' && (
                    <div className="mt-1 rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 p-3 text-[#fca5a5]">
                      {`{ "status": "failed", "error": { "code": "E_GATE_DENIED", "fix": "Respect the denial and ask the user how to proceed." } }`}
                    </div>
                  )}
                  {simPhase === 'approved' && (
                    <div className="space-y-2 pl-3 pt-1">
                      <div className="text-[#10b981]">✓ gate_9xK2 approved · resuming deploy…</div>
                      <div className="text-[#10b981]">✓ deployed · https://acme-notes.vercel.app</div>
                      <div>
                        <span className="text-[#667085]">$</span>{' '}
                        <span className="text-white">okship audit --min-score 90 --json</span>
                        <div className="pl-3 text-[#10b981]">✓ 98/100 (Grade A) · AI discovery 25/25 · compliance 15/15</div>
                      </div>
                      <div>
                        <span className="text-[#667085]">$</span>{' '}
                        <span className="text-white">okship launch --json</span>
                        <div className="pl-3 text-[#10b981]">✓ IndexNow 202 Accepted · launch kit ready</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Tactile Human Approval Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#232832] bg-[#111419] p-6 lg:col-span-5">
              <div>
                <div className="mb-4 flex items-center justify-between font-mono-tabular text-xs">
                  <span
                    className={
                      simPhase === 'paused'
                        ? 'text-[#f59e0b]'
                        : simPhase === 'approved'
                          ? 'text-[#10b981]'
                          : 'text-[#ef4444]'
                    }
                  >
                    ● {simPhase === 'paused' ? 'NEEDS_HUMAN' : simPhase === 'approved' ? 'APPROVED' : 'DENIED'}
                  </span>
                  <span className="rounded-full border border-[#f59e0b]/40 px-2 py-0.5 text-[10px] uppercase text-[#f59e0b]">
                    medium risk
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">
                  Confirm first production deploy for acme-notes
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#98a1b0]">
                  Your AI agent paused before publishing <code className="font-mono-tabular text-white">acme-notes</code> to Vercel production. No API token ever entered chat.
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#232832] bg-[#0b0d10] p-3.5 font-mono-tabular text-xs">
                  <div>
                    <dt className="text-[#667085]">agent</dt>
                    <dd className="mt-0.5 text-white">Claude Code</dd>
                  </div>
                  <div>
                    <dt className="text-[#667085]">provider</dt>
                    <dd className="mt-0.5 text-white">vercel</dd>
                  </div>
                  <div>
                    <dt className="text-[#667085]">estimated cost</dt>
                    <dd className="mt-0.5 text-[#10b981]">$0.00 (beta)</dd>
                  </div>
                  <div>
                    <dt className="text-[#667085]">gate id</dt>
                    <dd className="mt-0.5 text-white">gate_9xK2</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex gap-2.5">
                {simPhase === 'paused' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setSimPhase('approved')}
                      className="flex-1 rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399]"
                    >
                      Approve &amp; Continue
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimPhase('denied')}
                      className="rounded-xl border border-[#2e3440] px-4 py-2.5 text-sm text-[#d4d4d8] transition hover:border-[#ef4444]/60 hover:text-white"
                    >
                      Deny
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSimPhase('paused')}
                    className="w-full rounded-xl border border-[#2e3440] bg-[#161b22] px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#3f4654]"
                  >
                    Replay approval gate
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Discovery Matrix */}
        <section className="mt-20">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-white">Discoverable everywhere AI agents look</h2>
            <p className="mt-1 text-sm text-[#98a1b0]">
              Every manifest is generated from a single Zod v4 protocol package and verified in CI.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DISCOVERY_SURFACES.map((s) => (
              <Link
                key={s.label}
                href={s.href}
                className="group rounded-xl border border-[#232832] bg-[#111419] p-4 transition hover:border-[#10b981]/50"
              >
                <div className="text-xs text-[#98a1b0]">{s.label}</div>
                <div className="mt-1.5 font-mono-tabular text-xs font-medium text-white group-hover:text-[#10b981]">
                  {s.value}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Comparison */}
        <section className="mt-20">
          <h2 className="mb-6 text-2xl font-semibold text-white">Static boilerplates vs. okship</h2>
          <div className="overflow-x-auto rounded-2xl border border-[#232832] bg-[#111419]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#232832] font-mono-tabular text-xs text-[#98a1b0]">
                <tr>
                  <th className="px-5 py-3">Dimension</th>
                  <th className="px-5 py-3">Traditional boilerplate</th>
                  <th className="px-5 py-3 text-[#10b981]">okship</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1d222c] text-[#d4d4d8]">
                <tr>
                  <td className="px-5 py-3 font-medium text-white">Primary operator</td>
                  <td className="px-5 py-3 text-[#98a1b0]">Human reading docs</td>
                  <td className="px-5 py-3">AI agent via CLI / MCP / SKILL.md</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-white">Credentials</td>
                  <td className="px-5 py-3 text-[#98a1b0]">Copy-paste .env into chat</td>
                  <td className="px-5 py-3">Localhost form → OS keychain (zero leaks)</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-white">Errors &amp; pauses</td>
                  <td className="px-5 py-3 text-[#98a1b0]">Human-only prose</td>
                  <td className="px-5 py-3 font-mono-tabular text-xs">EXIT 20/21/22/23/40/41 + gate URL</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-white">Launch readiness</td>
                  <td className="px-5 py-3 text-[#98a1b0]">&ldquo;It compiles&rdquo;</td>
                  <td className="px-5 py-3">100-pt SEO, AI-discovery &amp; MoR compliance audit</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-white">Cost</td>
                  <td className="px-5 py-3 text-[#98a1b0]">$129–$299 upfront</td>
                  <td className="px-5 py-3 text-[#10b981]">Free during beta (MIT core)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-20 rounded-2xl border border-[#232832] bg-[#111419] p-8 text-center">
          <h2 className="text-2xl font-semibold text-white">Start without installing anything</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#98a1b0]">
            Run our deterministic 100-point audit on any live URL right now — or connect your agent to <code className="font-mono-tabular text-white">https://okship.vyrakit.com/mcp</code>.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/audit"
              className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399]"
            >
              Audit a URL free
            </Link>
            <Link
              href="/pricing"
              className="rounded-xl border border-[#2e3440] px-5 py-2.5 text-sm font-medium text-white transition hover:border-[#3f4654]"
            >
              Pricing &amp; Pro Waitlist
            </Link>
            <a
              href="https://glama.ai/mcp/connectors/io.github.okship-hq/okship"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#2e3440] px-5 py-2.5 text-sm font-medium text-[#d4d4d8] transition hover:border-[#10b981]/60 hover:text-white"
            >
              Inspect on Glama MCP
            </a>
            <a
              href="https://www.tensorblock.co/mcp/servers/github-okship-hq-okship-2df6cab0"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#2e3440] px-5 py-2.5 text-sm font-medium text-[#d4d4d8] transition hover:border-[#10b981]/60 hover:text-white"
            >
              TensorBlock MCP Index
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1d222c] py-8 text-center font-mono-tabular text-xs text-[#667085]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>
            okship-hq · MIT licensed · free beta ·{' '}
            <a href="mailto:support@okship.vyrakit.com" className="text-[#98a1b0] hover:text-white">
              support@okship.vyrakit.com
            </a>
          </span>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/refund" className="hover:text-white">Refund</Link>
            <Link href="/llms.txt" className="hover:text-white">/llms.txt</Link>
            <Link href="/SKILL.md" className="hover:text-white">/SKILL.md</Link>
            <Link href="/openapi.json" className="hover:text-white">/openapi.json</Link>
            <Link href="/.well-known/agent-card.json" className="hover:text-white">agent-card.json</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

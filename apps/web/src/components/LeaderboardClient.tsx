'use client';

import { Fragment, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { SiteHeader } from './SiteHeader';
import { trackUserAction } from './TelemetryBeacon';
import {
  getLeaderboardDomain,
  LEADERBOARD_ENTRIES,
  LEADERBOARD_SNAPSHOT_DATE,
  type LeaderboardCategory,
  type LeaderboardEntry
} from '@/lib/leaderboard-data';

type SortKey = 'score' | 'ai' | 'compliance' | 'security';

interface LiveEntry extends LeaderboardEntry {
  isUserSite?: boolean;
  shareUrl?: string;
  reAudited?: boolean;
}

const CATEGORY_LABELS: Record<LeaderboardCategory, string> = {
  boilerplates: 'SaaS Boilerplate',
  'ai-tools': 'AI & Dev Tool',
  'dev-infra': 'Dev Infra'
};

function gradeColor(grade: string): string {
  if (grade === 'A') return 'border-[#10b981]/50 bg-[#10b981]/15 text-[#6ee7b7]';
  if (grade === 'B') return 'border-[#38bdf8]/40 bg-[#38bdf8]/10 text-[#7dd3fc]';
  if (grade === 'C') return 'border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#fcd34d]';
  return 'border-[#ef4444]/40 bg-[#ef4444]/10 text-[#fca5a5]';
}

export function LeaderboardClient() {
  const [entries, setEntries] = useState<LiveEntry[]>(LEADERBOARD_ENTRIES);
  const [category, setCategory] = useState<'all' | LeaderboardCategory>('all');
  const [sortBy, setSortBy] = useState<SortKey>('score');
  const [query, setQuery] = useState('');
  const [expandedUrl, setExpandedUrl] = useState<string | null>('https://shipfa.st');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Benchmark user's own site
  const [userUrl, setUserUrl] = useState('');
  const [auditingUser, setAuditingUser] = useState(false);
  const [auditErr, setAuditErr] = useState<string | null>(null);
  const [reauditingUrl, setReauditingUrl] = useState<string | null>(null);

  const copy = async (text: string, key: string) => {
    const [kind, target] = key.split(':');
    trackUserAction(`lb_copy_${kind}`, target);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const stats = useMemo(() => {
    const ext = LEADERBOARD_ENTRIES.filter((e) => e.name !== 'okship');
    const bp = ext.filter((e) => e.category === 'boilerplates');
    return {
      totalExt: ext.length,
      avgScore: (ext.reduce((a, b) => a + b.score, 0) / ext.length).toFixed(1),
      gradeACount: ext.filter((e) => e.grade === 'A').length,
      bpCount: bp.length,
      bpAvg: (bp.reduce((a, b) => a + b.score, 0) / bp.length).toFixed(1),
      bpGradeA: bp.filter((e) => e.grade === 'A').length,
      missingLlmsPct: Math.round((100 * ext.filter((e) => !e.has_llms_txt).length) / ext.length),
      missingMdPct: Math.round((100 * ext.filter((e) => !e.has_markdown).length) / ext.length)
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (category !== 'all' && e.category !== category && !e.isUserSite) return false;
      if (q && !e.name.toLowerCase().includes(q) && !e.url.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'ai') {
        return b.category_scores.ai_discovery.earned - a.category_scores.ai_discovery.earned || b.score - a.score;
      }
      if (sortBy === 'compliance') {
        return b.category_scores.compliance.earned - a.category_scores.compliance.earned || b.score - a.score;
      }
      if (sortBy === 'security') {
        return b.category_scores.security.earned - a.category_scores.security.earned || b.score - a.score;
      }
      return b.score - a.score || b.category_scores.ai_discovery.earned - a.category_scores.ai_discovery.earned;
    });
  }, [entries, category, sortBy, query]);

  const mapApiToEntry = (
    rawUrl: string,
    payload: {
      share_url?: string;
      fix_prompt?: string;
      result: {
        final_url: string;
        checked_at: string;
        score: number;
        grade: 'A' | 'B' | 'C' | 'D' | 'F';
        category_scores: LeaderboardEntry['category_scores'];
        checks: Array<{
          id: string;
          title: string;
          category: string;
          weight: number;
          pass: boolean;
          evidence: string;
          fix: string;
        }>;
      };
    },
    existing?: LiveEntry
  ): LiveEntry => {
    const r = payload.result;
    const byId = Object.fromEntries(r.checks.map((c) => [c.id, c.pass]));
    let host = rawUrl;
    try {
      host = new URL(r.final_url || rawUrl).hostname.replace(/^www\./, '');
    } catch {
      // ignore
    }
    return {
      name: existing?.name ?? host,
      url: existing?.url ?? rawUrl,
      final_url: r.final_url,
      category: existing?.category ?? 'dev-infra',
      handle: existing?.handle ?? '',
      checked_at: r.checked_at,
      score: r.score,
      grade: r.grade,
      category_scores: r.category_scores,
      passed_count: r.checks.filter((c) => c.pass).length,
      total_checks: r.checks.length,
      has_llms_txt: Boolean(byId['ai.llms_txt']),
      has_markdown: Boolean(byId['ai.markdown_negotiation']),
      has_jsonld: Boolean(byId['ai.json_ld']),
      allows_ai_bots: Boolean(byId['ai.crawlers']),
      has_refund: Boolean(byId['comp.refund']),
      has_sec_headers: Boolean(byId['sec.headers']),
      failing_checks: r.checks
        .filter((c) => !c.pass)
        .map((c) => ({
          id: c.id,
          title: c.title,
          category: c.category,
          weight: c.weight,
          evidence: c.evidence,
          fix: c.fix
        })),
      fix_prompt: payload.fix_prompt ?? '',
      shareUrl: payload.share_url,
      isUserSite: existing ? existing.isUserSite : true,
      reAudited: true
    };
  };

  const benchmarkUserSite = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = userUrl.trim();
    if (!cleaned) return;
    const normalized = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    setAuditingUser(true);
    setAuditErr(null);
    try {
      const res = await fetch('/api/v1/audit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: normalized })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuditErr(data.error ?? `Audit failed (HTTP ${res.status})`);
        return;
      }
      const nextEntry = mapApiToEntry(normalized, data);
      setEntries((prev) => [nextEntry, ...prev.filter((p) => p.final_url !== nextEntry.final_url)]);
      setExpandedUrl(nextEntry.url);
      setUserUrl('');
    } catch (err) {
      setAuditErr((err as Error).message);
    } finally {
      setAuditingUser(false);
    }
  };

  const reauditExisting = async (entry: LiveEntry) => {
    setReauditingUrl(entry.url);
    try {
      const res = await fetch('/api/v1/audit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: entry.url })
      });
      const data = await res.json();
      if (!res.ok) return;
      const updated = mapApiToEntry(entry.url, data, entry);
      setEntries((prev) => prev.map((p) => (p.url === entry.url ? updated : p)));
      setExpandedUrl(entry.url);
    } finally {
      setReauditingUrl(null);
    }
  };

  const buildShareTweet = (entry: LiveEntry, rank: number) => {
    const domain = getLeaderboardDomain(entry.final_url || entry.url);
    const shareLink = entry.shareUrl ?? `https://okship.vyrakit.com/report/${domain}`;
    const topGap = entry.failing_checks[0]?.title;
    if (entry.isUserSite) {
      return `${entry.name} scored ${entry.score}/100 (Grade ${entry.grade}, #${rank}) on the 2026 AI Discoverability & Launch Readiness Index (AI Discovery ${entry.category_scores.ai_discovery.earned}/25).\n\nBenchmark your SaaS free: ${shareLink}`;
    }
    const mention = entry.handle ? ` (${entry.handle})` : '';
    const gapLine = topGap ? ` Top gap: ${topGap}.` : ' Passed all 23 checks.';
    return `Audited ${entry.name}${mention} with okship's open-source MCP server: ${entry.score}/100 (Grade ${entry.grade}) — AI Discovery ${entry.category_scores.ai_discovery.earned}/25.${gapLine}\n\nFull report + AI fix prompt: ${shareLink}`;
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] console-grid">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#232832] bg-[#111419] px-3 py-1 font-mono-tabular text-xs text-[#10b981]">
              ● LIVE BENCHMARK · Snapshot {LEADERBOARD_SNAPSHOT_DATE} · Measured via US MCP Server
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              2026 AI Discoverability &amp; Launch Readiness Index
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#98a1b0]">
              We ran <strong className="text-white">okship&apos;s deterministic 100-point audit</strong> (0 LLM guessing, 23 live HTTP checks) across {LEADERBOARD_ENTRIES.length} famous SaaS boilerplates, AI dev tools, and developer infrastructure sites. Click any row to inspect exact failures, embed an SVG score badge, or open its full report page.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/demo"
              className="rounded-xl bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
            >
              Try 9-Module SaaS Demo →
            </Link>
            <Link
              href="/audit"
              className="rounded-xl border border-[#232832] bg-[#111419] px-4 py-2 font-mono-tabular text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white"
            >
              Compare 2 URLs
            </Link>
          </div>
        </div>

        {/* Key Findings Stat Cards */}
        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
            <div className="text-xs text-[#98a1b0]">Avg score ({stats.totalExt} external sites)</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">
              {stats.avgScore} <span className="text-sm font-normal text-[#667085]">/ 100</span>
            </div>
            <div className="mt-1 text-xs text-[#667085]">Only {stats.gradeACount}/{stats.totalExt} earned Grade A</div>
          </div>
          <div className="rounded-2xl border border-[#f59e0b]/40 bg-[#111419] p-4">
            <div className="text-xs text-[#98a1b0]">Competing SaaS boilerplates</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-[#fcd34d]">
              {stats.bpGradeA} / {stats.bpCount} Grade A
            </div>
            <div className="mt-1 text-xs text-[#98a1b0]">Avg boilerplate score: {stats.bpAvg}/100</div>
          </div>
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
            <div className="text-xs text-[#98a1b0]">Missing /llms.txt</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">{stats.missingLlmsPct}%</div>
            <div className="mt-1 text-xs text-[#667085]">Incl. OpenAI, Anthropic &amp; ShipFast</div>
          </div>
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-4">
            <div className="text-xs text-[#98a1b0]">No Accept: text/markdown</div>
            <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">{stats.missingMdPct}%</div>
            <div className="mt-1 text-xs text-[#667085]">Vercel, Supabase &amp; Clerk all pass 25/25</div>
          </div>
        </section>

        {/* Benchmark Your Own Site Inline */}
        <section className="mt-6 rounded-2xl border border-[#10b981]/35 bg-[#111419] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Where does your site rank?</h2>
              <p className="text-xs text-[#98a1b0]">
                Run a live 100-point check right now and see how your SaaS stacks up against Vercel, Cursor, Stripe, and ShipFast.
              </p>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#6ee7b7]">Free · No sign-up</span>
          </div>
          <form onSubmit={benchmarkUserSite} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              required
              value={userUrl}
              onChange={(e) => setUserUrl(e.target.value)}
              placeholder="https://your-saas.com"
              className="flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 font-mono-tabular text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={auditingUser}
              className="rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
            >
              {auditingUser ? 'Auditing live…' : 'Benchmark My Site'}
            </button>
          </form>
          {auditErr && <p className="mt-2 text-xs text-[#fca5a5]">{auditErr}</p>}
        </section>

        {/* Filters & Sorting */}
        <section className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', `All (${entries.length})`],
                ['boilerplates', 'SaaS Boilerplates'],
                ['ai-tools', 'AI & Dev Tools'],
                ['dev-infra', 'Dev Infra']
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 font-mono-tabular text-xs transition ${
                  category === cat
                    ? 'bg-[#10b981] font-semibold text-[#052e16]'
                    : 'border border-[#232832] bg-[#111419] text-[#98a1b0] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter site..."
              className="w-40 rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 text-xs text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 font-mono-tabular text-xs text-[#d4d4d8] focus:border-[#10b981] focus:outline-none"
            >
              <option value="score">Sort: Overall (/100)</option>
              <option value="ai">Sort: AI Discovery (/25)</option>
              <option value="compliance">Sort: Compliance (/15)</option>
              <option value="security">Sort: Security (/20)</option>
            </select>
          </div>
        </section>

        {/* Ranked Table */}
        <section className="mt-4 overflow-x-auto rounded-2xl border border-[#232832] bg-[#111419]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#232832] font-mono-tabular text-[11px] uppercase tracking-wider text-[#98a1b0]">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Site</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">AI (/25)</th>
                <th className="px-4 py-3 text-center">llms.txt</th>
                <th className="px-4 py-3 text-center">Markdown</th>
                <th className="px-4 py-3 text-center">/refund</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1d222c]">
              {filtered.map((entry, idx) => {
                const rank = idx + 1;
                const isOpen = expandedUrl === entry.url;
                return (
                  <Fragment key={entry.url}>
                    <tr
                      onClick={() => setExpandedUrl(isOpen ? null : entry.url)}
                      className={`cursor-pointer transition hover:bg-[#161b22] ${
                        entry.isUserSite ? 'bg-[#10b981]/10' : entry.name === 'okship' ? 'bg-[#10b981]/5' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-mono-tabular text-xs text-[#667085]">{rank}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-white">{entry.name}</span>
                          {entry.isUserSite && (
                            <span className="rounded-full bg-[#10b981] px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#052e16]">
                              YOUR SITE
                            </span>
                          )}
                          {entry.reAudited && !entry.isUserSite && (
                            <span className="rounded-full border border-[#10b981]/40 px-2 py-0.5 font-mono-tabular text-[10px] text-[#6ee7b7]">
                              live
                            </span>
                          )}
                          <span className="rounded-md border border-[#232832] bg-[#0b0d10] px-1.5 py-0.5 text-[10px] text-[#98a1b0]">
                            {CATEGORY_LABELS[entry.category]}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono-tabular text-[11px] text-[#667085]">
                          {entry.url.replace(/^https?:\/\//, '')}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-tabular text-xs font-semibold ${gradeColor(entry.grade)}`}
                        >
                          {entry.score} · {entry.grade}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-xs text-white">
                        {entry.category_scores.ai_discovery.earned}/25
                      </td>
                      <td className="px-4 py-3 text-center font-mono-tabular text-xs">
                        <span className={entry.has_llms_txt ? 'text-[#10b981]' : 'text-[#ef4444]'}>
                          {entry.has_llms_txt ? '✓' : '✕'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono-tabular text-xs">
                        <span className={entry.has_markdown ? 'text-[#10b981]' : 'text-[#ef4444]'}>
                          {entry.has_markdown ? '✓' : '✕'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono-tabular text-xs">
                        <span className={entry.has_refund ? 'text-[#10b981]' : 'text-[#ef4444]'}>
                          {entry.has_refund ? '✓' : '✕'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-xs text-[#98a1b0]">
                        {isOpen ? 'Hide ▲' : `Inspect (${entry.failing_checks.length} gaps) ▼`}
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-[#0e1116]">
                        <td colSpan={8} className="px-5 py-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d222c] pb-4">
                            <div className="flex flex-wrap gap-3 font-mono-tabular text-xs text-[#98a1b0]">
                              <span>Sec: <strong className="text-white">{entry.category_scores.security.earned}/20</strong></span>
                              <span>SEO: <strong className="text-white">{entry.category_scores.seo.earned}/20</strong></span>
                              <span>AI: <strong className="text-white">{entry.category_scores.ai_discovery.earned}/25</strong></span>
                              <span>Social: <strong className="text-white">{entry.category_scores.social.earned}/10</strong></span>
                              <span>Compliance: <strong className="text-white">{entry.category_scores.compliance.earned}/15</strong></span>
                              <span>Perf: <strong className="text-white">{entry.category_scores.performance.earned}/10</strong></span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  copy(entry.fix_prompt, `fix:${entry.url}`);
                                }}
                                className="rounded-lg bg-[#10b981] px-3 py-1.5 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
                              >
                                {copiedKey === `fix:${entry.url}` ? 'Copied Prompt!' : 'Copy AI Fix Prompt'}
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  copy(buildShareTweet(entry, rank), `tweet:${entry.url}`);
                                }}
                                className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 font-mono-tabular text-xs text-white hover:border-[#10b981]"
                              >
                                {copiedKey === `tweet:${entry.url}` ? 'Copied X Post!' : 'Copy X Post'}
                              </button>
                              <button
                                type="button"
                                disabled={reauditingUrl === entry.url}
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  reauditExisting(entry);
                                }}
                                className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 font-mono-tabular text-xs text-[#98a1b0] hover:border-[#3f4654] hover:text-white disabled:opacity-50"
                              >
                                {reauditingUrl === entry.url ? 'Re-auditing…' : 'Re-audit Live'}
                              </button>
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    const dom = getLeaderboardDomain(entry.final_url || entry.url);
                                    copy(
                                      `[![okship AI Ready](https://okship.vyrakit.com/api/v1/badge/domain/${dom}.svg)](https://okship.vyrakit.com/report/${dom})`,
                                      `badge:${entry.url}`
                                    );
                                  }}
                                  className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 font-mono-tabular text-xs text-white hover:border-[#10b981]"
                                >
                                  {copiedKey === `badge:${entry.url}` ? 'Copied Badge!' : 'Copy README Badge'}
                                </button>
                                <Link
                                  href={
                                    entry.shareUrl
                                      ? entry.shareUrl.replace('https://okship.vyrakit.com', '')
                                      : `/report/${getLeaderboardDomain(entry.final_url || entry.url)}`
                                  }
                                  onClick={(ev) => ev.stopPropagation()}
                                  className="rounded-lg border border-[#10b981]/40 px-3 py-1.5 font-mono-tabular text-xs text-[#6ee7b7] hover:bg-[#10b981]/10"
                                >
                                  Full Report →
                                </Link>
                            </div>
                          </div>

                          {entry.failing_checks.length === 0 ? (
                            <p className="mt-4 text-xs text-[#6ee7b7]">
                              ✓ Passed all {entry.total_checks} deterministic checks across security, SEO, AI discoverability, social cards, compliance, and performance.
                            </p>
                          ) : (
                            <div className="mt-4 grid gap-2.5 md:grid-cols-2">
                              {entry.failing_checks.map((fc) => (
                                <div key={fc.id} className="rounded-xl border border-[#232832] bg-[#111419] p-3.5 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-white">{fc.title}</span>
                                    <span className="font-mono-tabular text-[11px] text-[#fca5a5]">-{fc.weight} pts</span>
                                  </div>
                                  <div className="mt-1 font-mono-tabular text-[11px] text-[#98a1b0]">{fc.evidence}</div>
                                  <div className="mt-1.5 text-[#6ee7b7]">Fix: {fc.fix}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Methodology & CTA */}
        <section className="mt-10 grid gap-4 md:grid-cols-12">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 md:col-span-7">
            <h2 className="text-base font-semibold text-white">Transparent Methodology</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#98a1b0]">
              <li>• Every score was measured live on <strong className="text-white">{LEADERBOARD_SNAPSHOT_DATE}</strong> from Vercel US (<code className="font-mono-tabular text-white">iad1</code>) via okship&apos;s open-source remote MCP server (<code className="font-mono-tabular text-white">https://okship.vyrakit.com/mcp</code>).</li>
              <li>• Rubric is 100% deterministic (zero LLM variance): Security (20), SEO (20), AI Discoverability (25: <code className="font-mono-tabular text-white">/llms.txt</code>, AI bots in <code className="font-mono-tabular text-white">robots.txt</code>, JSON-LD, <code className="font-mono-tabular text-white">Accept: text/markdown</code>), Social Cards (10), Compliance (15), Performance (10).</li>
              <li>• Origins returning Cloudflare/WAF HTTP 403 bot challenges are excluded from the index for fairness. Site owners can click <strong className="text-white">Re-audit Live</strong> at any time to verify improvements immediately.</li>
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#10b981]/40 bg-[#111419] p-6 md:col-span-5">
            <div>
              <div className="font-mono-tabular text-xs text-[#10b981]">SHIP AT 100/100 ON DAY ONE</div>
              <h2 className="mt-2 text-lg font-semibold text-white">
                Generate an audit-passing 9-module AI SaaS in 1 command
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#98a1b0]">
                MIT open source, free during beta. Includes Better Auth (Magic Links + OAuth), 4 billing providers, atomic AI credits, streaming AI, Markdown blog + RSS + OG, Founder Admin, and 25/25 AI discovery out of the box.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/demo"
                className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
              >
                Open Interactive Demo
              </Link>
              <Link
                href="/vs/shipfast"
                className="rounded-xl border border-[#232832] px-4 py-2 text-xs font-medium text-white hover:border-[#10b981]"
              >
                okship vs ShipFast
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

'use client';

import { useState, type FormEvent } from 'react';
import type { VisibilityRadarResult } from '@okship/core';
import { trackUserAction } from './TelemetryBeacon';

function scoreBadgeTone(score: number): string {
  if (score >= 80) return 'border-[#10b981]/50 bg-[#10b981]/15 text-[#6ee7b7]';
  if (score >= 55) return 'border-[#f59e0b]/45 bg-[#f59e0b]/15 text-[#fcd34d]';
  return 'border-[#ef4444]/45 bg-[#ef4444]/15 text-[#fca5a5]';
}

export function VisibilityRadarPanel(props: {
  domain: string;
  targetUrl: string;
  initialReport: VisibilityRadarResult | null;
}) {
  const [report, setReport] = useState<VisibilityRadarResult | null>(props.initialReport);
  const [query, setQuery] = useState(props.initialReport?.category ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const runProbe = async (force = false) => {
    setLoading(true);
    setError(null);
    trackUserAction('report_run_visibility_radar', props.domain);
    try {
      const res = await fetch('/api/v1/visibility', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: props.targetUrl,
          query: query.trim() || undefined,
          force
        })
      });
      const data = (await res.json()) as { result?: VisibilityRadarResult; error?: string };
      if (!res.ok || !data.result) {
        setError(data.error ?? `Radar check failed (HTTP ${res.status})`);
        return;
      }
      setReport(data.result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runProbe(true);
  };

  const copyFixPrompt = async () => {
    if (!report?.fix_prompt) return;
    trackUserAction('radar_copy_geo_fix_prompt', props.domain);
    try {
      await navigator.clipboard.writeText(report.fix_prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!report) {
    return (
      <section className="mt-6 rounded-2xl border border-[#10b981]/40 bg-[#111419] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="font-mono-tabular text-xs text-[#10b981]">
              ● LIVE AI SEARCH VISIBILITY RADAR · BEYOND STATIC CODE CHECKS
            </div>
            <h2 className="mt-1.5 text-lg font-semibold text-white">
              Does AI actually recommend {props.domain} — or your competitors?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#98a1b0]">
              Runs a live AI buyer simulation plus real external citation checks across Hacker News, GitHub, Wikidata, and Web Archive to reveal which competitors AI recommends instead of you.
            </p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            id="radar-buyer-query-empty"
            name="buyer_query"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Optional buyer query (e.g. best AI note taker, Next.js SaaS boilerplate)"
            className="flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2 text-xs text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 rounded-xl bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
          >
            {loading ? 'Probing live AI & citations…' : 'Run Live AI Visibility Radar (Free) →'}
          </button>
        </form>
        {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
      </section>
    );
  }

  const ext = report.external_authority;

  return (
    <section className="mt-6 rounded-2xl border border-[#10b981]/40 bg-[#111419] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="font-mono-tabular text-xs text-[#10b981]">
            ● LIVE AI SEARCH VISIBILITY RADAR · {report.probe_mode.replace(/_/g, ' ').toUpperCase()}
          </div>
          <h2 className="mt-1.5 text-xl font-semibold text-white">
            Buyer Query: &ldquo;{report.buyer_query}&rdquo;
          </h2>
          <p className="mt-1 text-xs text-[#98a1b0]">{report.probe_mode_note}</p>
        </div>
        <div className={`rounded-2xl border px-4 py-3 text-center ${scoreBadgeTone(report.visibility_score)}`}>
          <div className="font-mono-tabular text-3xl font-bold">{report.visibility_score}</div>
          <div className="font-mono-tabular text-[11px] uppercase">
            AI Visibility · Grade {report.visibility_grade}
          </div>
        </div>
      </div>

      {/* 4 Real External Signal Cards */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3.5">
          <div className="text-[11px] text-[#98a1b0]">Live AI Recommendation Rate</div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold text-white">
            {report.mention_summary.engines_checked > 0
              ? `${report.mention_summary.engines_mentioned}/${report.mention_summary.engines_checked} (${report.mention_summary.mention_rate_pct}%)`
              : 'Standby'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#667085]">
            {report.mention_summary.best_rank
              ? `Best rank: #${report.mention_summary.best_rank}`
              : report.mention_summary.engines_checked > 0
                ? 'Not recommended yet'
                : 'External authority scored'}
          </div>
        </div>

        <div className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3.5">
          <div className="text-[11px] text-[#98a1b0]">Hacker News Citations</div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold text-white">
            {ext.hacker_news.domain_mentions.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-[#667085]">
            {ext.hacker_news.domain_mentions > 0 ? 'Indexed in HN threads' : '0 discussions found'}
          </div>
        </div>

        <div className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3.5">
          <div className="text-[11px] text-[#98a1b0]">GitHub Ecosystem Mentions</div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold text-white">
            {ext.github.domain_repos.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-[#667085]">
            Public repos citing {report.domain}
          </div>
        </div>

        <div className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3.5">
          <div className="text-[11px] text-[#98a1b0]">Knowledge Graph &amp; Archive</div>
          <div className="mt-1 font-mono-tabular text-sm font-semibold text-white">
            {ext.wikidata.found ? `✓ Wikidata (${ext.wikidata.entity_id})` : '✕ No Wikidata Entity'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#667085]">
            {ext.web_archive.archived
              ? `✓ Wayback (${ext.web_archive.latest_snapshot})`
              : '✕ Not in Web Archive'}
          </div>
        </div>
      </div>

      {/* Engine Verdicts */}
      {report.engines.length > 0 && (
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {report.engines.map((eng) => (
            <div key={eng.id} className="rounded-xl border border-[#232832] bg-[#0b0d10] p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">{eng.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-tabular text-[10px] ${
                    eng.status !== 'ok'
                      ? 'bg-[#232832] text-[#98a1b0]'
                      : eng.mentioned
                        ? 'bg-[#10b981]/20 text-[#6ee7b7]'
                        : 'bg-[#ef4444]/15 text-[#fca5a5]'
                  }`}
                >
                  {eng.status !== 'ok'
                    ? eng.status
                    : eng.mentioned
                      ? eng.rank
                        ? `RECOMMENDED #${eng.rank}`
                        : 'MENTIONED'
                      : 'NOT MENTIONED'}
                </span>
              </div>
              <div className="mt-1 font-mono-tabular text-[11px] text-[#667085]">
                Model: {eng.model} · {(eng.latency_ms / 1000).toFixed(1)}s
              </div>
              <p className="mt-2 text-[#d4d4d8]">{eng.verdict}</p>
              {eng.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {eng.citations.slice(0, 3).map((cit) => (
                    <a
                      key={cit}
                      href={cit}
                      target="_blank"
                      rel="noreferrer"
                      className="max-w-[220px] truncate rounded border border-[#232832] px-2 py-0.5 font-mono-tabular text-[10px] text-[#6ee7b7] hover:border-[#10b981]"
                    >
                      {cit.replace(/^https?:\/\//, '')}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Competitors Surfaced Instead */}
      {report.top_competitors.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-white">
            Competitors AI &amp; Community Sources Recommend Instead ({report.top_competitors.length})
          </h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {report.top_competitors.slice(0, 6).map((c) => (
              <div key={`${c.name}-${c.domain}`} className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{c.name}</span>
                  <span className="rounded border border-[#232832] bg-[#111419] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#98a1b0]">
                    {c.source}
                  </span>
                </div>
                {c.domain && (
                  <div className="mt-0.5 font-mono-tabular text-[11px] text-[#6ee7b7]">{c.domain}</div>
                )}
                <p className="mt-1 text-[11px] text-[#98a1b0]">{c.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key Visibility Gaps & Actions */}
      {report.key_gaps.length > 0 && (
        <div className="mt-5 rounded-xl border border-[#ef4444]/30 bg-[#ef4444]/5 p-4">
          <div className="font-mono-tabular text-[11px] font-semibold text-[#fca5a5]">
            {report.mention_summary.engines_mentioned > 0
              ? `REMAINING AI VISIBILITY GAPS FOR ${report.brand.toUpperCase()}`
              : `WHY AI ISN'T RECOMMENDING ${report.brand.toUpperCase()} YET`}
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-[#e4e4e7]">
            {report.key_gaps.map((g) => (
              <li key={g}>• {g}</li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#1d222c] pt-4">
        <button
          type="button"
          onClick={copyFixPrompt}
          className="rounded-xl bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
        >
          {copied ? '✓ Copied GEO + Cursor Fix Prompt!' : 'Copy GEO + Cursor Fix Prompt'}
        </button>
        <input
          id="radar-buyer-query"
          name="buyer_query"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Test a different buyer query…"
          className="min-w-[220px] flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 text-xs text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2 font-mono-tabular text-xs text-white hover:border-[#10b981] disabled:opacity-50"
        >
          {loading ? 'Re-testing…' : 'Test Custom Query ↻'}
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
    </section>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { AuditResult } from '@okship/protocol';
import { AuditReportActions } from '@/components/AuditReportActions';

interface AuditResponse {
  id: string;
  share_url: string;
  fix_prompt?: string;
  result: AuditResult;
}

function normalizeInputUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function fallbackFixPrompt(result: AuditResult): string {
  const failing = result.checks.filter((c) => !c.pass);
  if (failing.length === 0) {
    return `${result.final_url} already scored ${result.score}/100 (Grade ${result.grade}). No fixes required.`;
  }
  return [
    `Fix the following ${failing.length} failing launch checks on ${result.final_url} (${result.score}/100, Grade ${result.grade}):`,
    '',
    ...failing.map((c) => `- [${c.category}] ${c.title}: ${c.fix}`)
  ].join('\n');
}

function gradeBadgeClass(score: number): string {
  if (score >= 80) return 'bg-[#10b981]/15 text-[#10b981]';
  if (score >= 60) return 'bg-[#f59e0b]/15 text-[#f59e0b]';
  return 'bg-[#ef4444]/15 text-[#fca5a5]';
}

export function AuditClient() {
  const [mode, setMode] = useState<'single' | 'compare'>('single');
  const [url, setUrl] = useState('');
  const [urlB, setUrlB] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditResponse | null>(null);
  const [compare, setCompare] = useState<{ a: AuditResponse; b: AuditResponse } | null>(null);

  const runSingle = async (rawTarget: string) => {
    const target = normalizeInputUrl(rawTarget);
    if (!target) return;
    setMode('single');
    setUrl(target);
    setError(null);
    setLoading(true);
    setReport(null);
    setCompare(null);
    try {
      const res = await fetch('/api/v1/audit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: target })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Audit failed.');
      } else {
        setReport(data as AuditResponse);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const runCompare = async (rawA: string, rawB: string) => {
    const targetA = normalizeInputUrl(rawA);
    const targetB = normalizeInputUrl(rawB);
    if (!targetA || !targetB) return;
    setMode('compare');
    setUrl(targetA);
    setUrlB(targetB);
    setError(null);
    setLoading(true);
    setReport(null);
    setCompare(null);
    try {
      const [resA, resB] = await Promise.all([
        fetch('/api/v1/audit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url: targetA })
        }),
        fetch('/api/v1/audit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url: targetB })
        })
      ]);
      const [dataA, dataB] = await Promise.all([resA.json(), resB.json()]);
      if (!resA.ok) {
        setError(`Site A failed: ${dataA.error ?? 'Audit failed.'}`);
      } else if (!resB.ok) {
        setError(`Site B failed: ${dataB.error ?? 'Audit failed.'}`);
      } else {
        setCompare({ a: dataA as AuditResponse, b: dataB as AuditResponse });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'compare') {
      void runCompare(url, urlB);
    } else {
      void runSingle(url);
    }
  };

  const delta = compare ? compare.a.result.score - compare.b.result.score : 0;
  const gaps = compare
    ? compare.a.result.checks.filter((c) => {
        const other = compare.b.result.checks.find((x) => x.id === c.id);
        return !c.pass && Boolean(other?.pass);
      })
    : [];

  return (
    <div>
      {/* Mode toggle */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#232832] bg-[#111419] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('single');
              setCompare(null);
            }}
            className={`rounded-lg px-3.5 py-1.5 font-medium transition ${
              mode === 'single' ? 'bg-[#10b981] text-[#052e16]' : 'text-[#98a1b0] hover:text-white'
            }`}
          >
            Single Audit
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('compare');
              setReport(null);
            }}
            className={`rounded-lg px-3.5 py-1.5 font-medium transition ${
              mode === 'compare' ? 'bg-[#10b981] text-[#052e16]' : 'text-[#98a1b0] hover:text-white'
            }`}
          >
            Compare Two URLs
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            disabled={loading}
            onClick={() => void runSingle('https://okship.vyrakit.com')}
            className="rounded-lg border border-[#232832] bg-[#111419] px-2.5 py-1.5 font-mono-tabular text-[#98a1b0] hover:border-[#10b981]/50 hover:text-white disabled:opacity-50"
          >
            Audit okship.vyrakit.com
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void runSingle('https://shipfa.st')}
            className="rounded-lg border border-[#232832] bg-[#111419] px-2.5 py-1.5 font-mono-tabular text-[#98a1b0] hover:border-[#10b981]/50 hover:text-white disabled:opacity-50"
          >
            Audit shipfa.st
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void runCompare('https://okship.vyrakit.com', 'https://shipfa.st')}
            className="rounded-lg border border-[#10b981]/40 bg-[#10b981]/10 px-2.5 py-1.5 font-mono-tabular text-[#6ee7b7] hover:bg-[#10b981]/20 disabled:opacity-50"
          >
            Compare okship vs shipfa.st
          </button>
        </div>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={mode === 'compare' ? 'Site A (e.g. https://yoursite.com)' : 'https://example.com'}
          required
          className="flex-1 rounded-xl border border-[#232832] bg-[#111419] px-4 py-3 font-mono-tabular text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        {mode === 'compare' && (
          <input
            type="text"
            value={urlB}
            onChange={(e) => setUrlB(e.target.value)}
            placeholder="Site B (e.g. https://shipfa.st)"
            required
            className="flex-1 rounded-xl border border-[#232832] bg-[#111419] px-4 py-3 font-mono-tabular text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
          />
        )}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#10b981] px-6 py-3 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399] disabled:opacity-60"
        >
          {loading ? 'Auditing…' : mode === 'compare' ? 'Compare Sites' : 'Run Free Audit'}
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 p-4 font-mono-tabular text-xs text-[#fca5a5]">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-8 space-y-6">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono-tabular text-xs text-[#98a1b0]">{report.result.final_url}</div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="font-mono-tabular text-4xl font-semibold text-white">
                    {report.result.score}
                    <span className="text-lg text-[#667085]">/100</span>
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono-tabular text-xs font-semibold ${gradeBadgeClass(report.result.score)}`}>
                    Grade {report.result.grade}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#98a1b0]">{report.result.summary}</p>
              </div>
              <Link
                href={`/audit/${report.id}`}
                className="rounded-lg border border-[#2e3440] px-3 py-2 font-mono-tabular text-xs text-white hover:border-[#10b981]/60"
              >
                Permalink: /audit/{report.id}
              </Link>
            </div>
            <AuditReportActions
              id={report.id}
              shareUrl={report.share_url}
              fixPrompt={report.fix_prompt ?? fallbackFixPrompt(report.result)}
            />
          </div>

          <div className="space-y-2">
            {report.result.checks.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[#232832] bg-[#111419] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className={c.pass ? 'text-[#10b981]' : 'text-[#f59e0b]'}>
                      {c.pass ? '✓' : '●'}
                    </span>
                    <span className="text-sm font-medium text-white">{c.title}</span>
                    <span className="font-mono-tabular text-[11px] text-[#667085]">{c.category}</span>
                  </div>
                  <div className="mt-1 pl-5 font-mono-tabular text-xs text-[#98a1b0]">{c.evidence}</div>
                  {!c.pass && (
                    <div className="mt-1 pl-5 text-xs text-[#fbbf24]">Fix: {c.fix}</div>
                  )}
                </div>
                <div className="pl-5 font-mono-tabular text-xs text-[#d4d4d8] sm:pl-0">
                  {c.earned}/{c.weight}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {compare && (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { label: 'Site A', item: compare.a },
              { label: 'Site B', item: compare.b }
            ].map(({ label, item }) => (
              <div key={label} className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
                <div className="flex items-center justify-between text-xs text-[#667085]">
                  <span className="font-mono-tabular uppercase">{label}</span>
                  <Link href={`/audit/${item.id}`} className="font-mono-tabular text-[#98a1b0] hover:text-white">
                    Full report →
                  </Link>
                </div>
                <div className="mt-1 truncate font-mono-tabular text-xs text-[#98a1b0]">{item.result.final_url}</div>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="font-mono-tabular text-3xl font-semibold text-white">
                    {item.result.score}
                    <span className="text-sm text-[#667085]">/100</span>
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono-tabular text-xs font-semibold ${gradeBadgeClass(item.result.score)}`}>
                    Grade {item.result.grade}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Category Breakdown</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono-tabular text-xs font-semibold ${
                  delta >= 0 ? 'bg-[#10b981]/15 text-[#10b981]' : 'bg-[#f59e0b]/15 text-[#f59e0b]'
                }`}
              >
                Site A vs B: {delta >= 0 ? `+${delta}` : delta} pts
              </span>
            </div>
            <div className="space-y-4">
              {Object.entries(compare.a.result.category_scores).map(([catId, catA]) => {
                const catB = compare.b.result.category_scores[catId as keyof typeof compare.b.result.category_scores];
                const pctA = catA.possible > 0 ? Math.round((catA.earned / catA.possible) * 100) : 0;
                const pctB = catB && catB.possible > 0 ? Math.round((catB.earned / catB.possible) * 100) : 0;
                const label = catId.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
                return (
                  <div key={catId}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-white">{label}</span>
                      <span className="font-mono-tabular text-[#98a1b0]">
                        A: <strong className="text-[#10b981]">{catA.earned}/{catA.possible}</strong> · B: {catB?.earned ?? 0}/{catA.possible}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-2 overflow-hidden rounded-full bg-[#0b0d10]">
                        <div className="h-full rounded-full bg-[#10b981]" style={{ width: `${pctA}%` }} />
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#0b0d10]">
                        <div className="h-full rounded-full bg-[#64748b]" style={{ width: `${pctB}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {gaps.length > 0 && (
            <div className="rounded-2xl border border-[#f59e0b]/30 bg-[#f59e0b]/5 p-5">
              <h2 className="text-sm font-semibold text-white">Gaps where Site A trails Site B ({gaps.length})</h2>
              <div className="mt-3 space-y-2">
                {gaps.map((g) => (
                  <div key={g.id} className="rounded-xl border border-[#232832] bg-[#111419] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-white">{g.title}</span>
                      <span className="font-mono-tabular text-[#fbbf24]">-{g.weight - g.earned} pts</span>
                    </div>
                    <div className="mt-1 text-xs text-[#98a1b0]">Fix: {g.fix}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <h2 className="mb-1 text-sm font-semibold text-white">Fix Site A with an AI Agent</h2>
            <p className="text-xs text-[#98a1b0]">Copy a ready-to-paste prompt targeting only Site A&apos;s failing checks.</p>
            <AuditReportActions
              id={compare.a.id}
              shareUrl={compare.a.share_url}
              fixPrompt={compare.a.fix_prompt ?? fallbackFixPrompt(compare.a.result)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

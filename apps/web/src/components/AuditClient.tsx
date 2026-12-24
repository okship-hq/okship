'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { AuditResult } from '@okship/protocol';

interface AuditResponse {
  id: string;
  share_url: string;
  result: AuditResult;
}

export function AuditClient() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditResponse | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setReport(null);
    let target = url.trim();
    if (target && !target.startsWith('http://') && !target.startsWith('https://')) {
      target = `https://${target}`;
    }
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

  return (
    <div>
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          required
          className="flex-1 rounded-xl border border-[#232832] bg-[#111419] px-4 py-3 font-mono-tabular text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#10b981] px-6 py-3 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399] disabled:opacity-60"
        >
          {loading ? 'Auditing…' : 'Run Free Audit'}
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 p-4 font-mono-tabular text-xs text-[#fca5a5]">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <div>
              <div className="font-mono-tabular text-xs text-[#98a1b0]">{report.result.final_url}</div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono-tabular text-4xl font-semibold text-white">
                  {report.result.score}
                  <span className="text-lg text-[#667085]">/100</span>
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono-tabular text-xs font-semibold ${
                    report.result.score >= 80
                      ? 'bg-[#10b981]/15 text-[#10b981]'
                      : report.result.score >= 60
                        ? 'bg-[#f59e0b]/15 text-[#f59e0b]'
                        : 'bg-[#ef4444]/15 text-[#fca5a5]'
                  }`}
                >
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
    </div>
  );
}

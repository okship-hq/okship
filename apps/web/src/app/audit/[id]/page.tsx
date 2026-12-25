import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buildAuditFixPrompt } from '@okship/core';
import { SiteHeader } from '@/components/SiteHeader';
import { AuditReportActions } from '@/components/AuditReportActions';
import { getAuditById } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AuditReportPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const rec = await getAuditById(id);
  if (!rec) notFound();
  const fixPrompt = buildAuditFixPrompt(rec.result);
  const shareUrl = `https://okship.vyrakit.com/audit/${rec.id}`;

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <Link href="/audit" className="text-xs font-mono-tabular text-[#98a1b0] hover:text-white">
          ← Run another audit
        </Link>
        <div className="mt-4 rounded-2xl border border-[#232832] bg-[#111419] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="font-mono-tabular text-xs text-[#98a1b0]">{rec.result.final_url}</div>
              <div className="mt-1 font-mono-tabular text-4xl font-semibold text-white">
                {rec.score}/100 <span className="text-lg text-[#10b981]">Grade {rec.grade}</span>
              </div>
              <p className="mt-2 text-sm text-[#98a1b0]">{rec.result.summary}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/v1/badge/${rec.id}`}
              alt={`okship audit score ${rec.score}/100 grade ${rec.grade}`}
              height={22}
            />
          </div>
          <AuditReportActions id={rec.id} shareUrl={shareUrl} fixPrompt={fixPrompt} />
          <div className="mt-4 rounded-xl border border-[#232832] bg-[#0b0d10] p-3">
            <div className="font-mono-tabular text-[11px] uppercase text-[#667085]">README Badge (Markdown)</div>
            <code className="mt-1 block overflow-x-auto whitespace-nowrap font-mono-tabular text-xs text-[#10b981]">
              {`[![okship audit](https://okship.vyrakit.com/api/v1/badge/${rec.id})](https://okship.vyrakit.com/audit/${rec.id})`}
            </code>
          </div>
        </div>
        <div className="mt-6 space-y-2">
          {rec.result.checks.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#111419] p-4">
              <div>
                <div className="text-sm font-medium text-white">
                  <span className={c.pass ? 'mr-2 text-[#10b981]' : 'mr-2 text-[#f59e0b]'}>
                    {c.pass ? '✓' : '●'}
                  </span>
                  {c.title}
                </div>
                <div className="mt-1 font-mono-tabular text-xs text-[#98a1b0]">{c.evidence}</div>
              </div>
              <div className="font-mono-tabular text-xs text-[#d4d4d8]">
                {c.earned}/{c.weight}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

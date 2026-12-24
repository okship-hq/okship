import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { DOC_PAGES } from '@/lib/content';

export default function DocsIndexPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-white">Documentation</h1>
            <p className="mt-2 text-sm text-[#98a1b0]">
              Every doc page is available as clean Markdown via <code className="font-mono-tabular text-white">.md</code> or <code className="font-mono-tabular text-white">Accept: text/markdown</code>.
            </p>
          </div>
          <Link
            href="/llms-full.txt"
            className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 font-mono-tabular text-xs text-[#10b981] hover:border-[#10b981]/50"
          >
            /llms-full.txt
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {DOC_PAGES.map((doc) => (
            <Link
              key={doc.slug}
              href={`/docs/${doc.slug}`}
              className="rounded-xl border border-[#232832] bg-[#111419] p-5 transition hover:border-[#10b981]/50"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium text-white">{doc.title}</h2>
                <span className="font-mono-tabular text-[10px] text-[#667085]">.md</span>
              </div>
              <p className="mt-1.5 text-sm text-[#98a1b0]">{doc.summary}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

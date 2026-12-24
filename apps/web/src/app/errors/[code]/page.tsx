import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ERROR_CODE_LIST, getErrorDef } from '@okship/protocol';
import { SiteHeader } from '@/components/SiteHeader';

export function generateStaticParams() {
  return ERROR_CODE_LIST.map((e) => ({ code: e.code }));
}

export default async function ErrorCodePage(props: { params: Promise<{ code: string }> }) {
  const { code } = await props.params;
  const def = getErrorDef(code);
  if (!def) notFound();

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono-tabular text-xs text-[#f59e0b]">EXIT {def.exit_code}</span>
          <a href={`/errors/${def.code}.md`} className="font-mono-tabular text-xs text-[#10b981] hover:underline">
            View .md
          </a>
        </div>
        <h1 className="font-mono-tabular text-2xl font-semibold text-white">{def.code}</h1>
        <p className="mt-2 text-lg text-[#d4d4d8]">{def.title}</p>
        <div className="mt-6 rounded-xl border border-[#232832] bg-[#111419] p-5">
          <div className="font-mono-tabular text-xs uppercase text-[#667085]">Recommended Fix</div>
          <p className="mt-2 text-sm leading-relaxed text-[#e4e4e7]">{def.fix}</p>
          <div className="mt-4 font-mono-tabular text-xs text-[#98a1b0]">
            retryable: <span className="text-white">{String(def.retryable)}</span>
          </div>
        </div>
        <Link href="/docs/errors" className="mt-6 inline-block text-sm text-[#98a1b0] hover:text-white">
          ← All error codes
        </Link>
      </main>
    </div>
  );
}

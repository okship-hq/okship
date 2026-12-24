import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { DOC_PAGES, getDocBySlug } from '@/lib/content';

export function generateStaticParams() {
  return DOC_PAGES.map((d) => ({ slug: d.slug }));
}

export default async function DocPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const doc = getDocBySlug(slug);
  if (!doc) notFound();

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[200px_1fr]">
        <aside className="space-y-1 text-sm">
          {DOC_PAGES.map((d) => (
            <Link
              key={d.slug}
              href={`/docs/${d.slug}`}
              className={`block rounded-lg px-3 py-1.5 transition ${
                d.slug === slug
                  ? 'bg-[#161b22] font-medium text-white'
                  : 'text-[#98a1b0] hover:text-white'
              }`}
            >
              {d.title}
            </Link>
          ))}
        </aside>
        <article>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#232832] pb-4">
            <h1 className="text-2xl font-semibold text-white">{doc.title}</h1>
            <a
              href={`/docs/${doc.slug}.md`}
              className="rounded-md border border-[#232832] bg-[#111419] px-2.5 py-1 font-mono-tabular text-xs text-[#10b981] hover:border-[#10b981]/50"
            >
              View as .md
            </a>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#111419] p-6 font-mono-tabular text-xs leading-relaxed text-[#e4e4e7]">
            {doc.markdown}
          </pre>
        </article>
      </main>
    </div>
  );
}

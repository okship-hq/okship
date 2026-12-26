import type { Metadata } from 'next';
import Link from 'next/link';
import { buildAuditFixPrompt, generateLaunchFiles } from '@okship/core';
import { SiteHeader } from '@/components/SiteHeader';
import { ReportActionsClient } from '@/components/ReportActionsClient';
import { VisibilityRadarPanel } from '@/components/VisibilityRadarPanel';
import {
  findLeaderboardEntryByDomain,
  getLeaderboardDomain,
  LEADERBOARD_ENTRIES,
  type LeaderboardEntry
} from '@/lib/leaderboard-data';
import { extractDomainSlug, getCachedVisibilityReport, getLatestAuditByDomain } from '@/lib/store';

export const dynamicParams = true;

export function generateStaticParams() {
  return LEADERBOARD_ENTRIES.map((e) => ({
    domain: getLeaderboardDomain(e)
  }));
}

async function resolveDomainReport(rawDomain: string): Promise<{
  domain: string;
  entry: LeaderboardEntry | null;
  source: 'live' | 'index' | 'missing';
}> {
  const domain = extractDomainSlug(decodeURIComponent(rawDomain));
  const indexed = findLeaderboardEntryByDomain(domain);
  const live = await getLatestAuditByDomain(domain);

  if (live) {
    const r = live.result;
    const byId = Object.fromEntries(r.checks.map((c) => [c.id, c.pass]));
    return {
      domain,
      source: 'live',
      entry: {
        name: indexed?.name ?? domain,
        url: indexed?.url ?? `https://${domain}`,
        final_url: r.final_url,
        category: indexed?.category ?? 'dev-infra',
        handle: indexed?.handle ?? '',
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
        fix_prompt: buildAuditFixPrompt(r)
      }
    };
  }

  if (indexed) {
    return { domain, entry: indexed, source: 'index' };
  }

  return { domain, entry: null, source: 'missing' };
}

export async function generateMetadata(props: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain: raw } = await props.params;
  const [{ domain, entry }, vis] = await Promise.all([
    resolveDomainReport(raw),
    getCachedVisibilityReport(decodeURIComponent(raw))
  ]);
  const ogImageUrl = `https://okship.vyrakit.com/api/v1/og/report/${domain}`;
  const reportUrl = `https://okship.vyrakit.com/report/${domain}`;

  if (!entry) {
    const title = `${domain} — AI Search Visibility & Launch Audit | okship`;
    const description = `Run a free AI Search Visibility radar & 23-check launch audit (/llms.txt, AI bots, security, SEO & Cursor fix files) for ${domain}.`;
    return {
      title,
      description,
      alternates: { canonical: reportUrl },
      openGraph: {
        title,
        description,
        url: reportUrl,
        images: [{ url: ogImageUrl, width: 1200, height: 630, alt: title }]
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImageUrl]
      }
    };
  }

  const brand = vis?.brand || entry.name;
  const cardTitle = vis
    ? `${brand} (${domain}): ${vis.visibility_score}/100 AI Visibility (${vis.visibility_grade}) · ${entry.score}/100 Tech (${entry.grade})`
    : `${brand} (${domain}): ${entry.score}/100 Launch & AI Discoverability (Grade ${entry.grade})`;
  const compsText =
    vis && vis.top_competitors.length > 0
      ? ` Competitors surfaced: ${vis.top_competitors.slice(0, 3).map((c) => c.name).join(', ')}.`
      : '';
  const cardDesc = `AI Discovery ${entry.category_scores.ai_discovery.earned}/25 · ${entry.passed_count}/${entry.total_checks} checks passed.${compsText} Free 1-click Cursor fix prompt & 7 drop-in files.`;

  return {
    title: cardTitle,
    description: cardDesc,
    alternates: { canonical: reportUrl },
    openGraph: {
      title: cardTitle,
      description: cardDesc,
      url: reportUrl,
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: cardTitle }]
    },
    twitter: {
      card: 'summary_large_image',
      title: cardTitle,
      description: cardDesc,
      images: [ogImageUrl]
    }
  };
}

function gradeBadgeClass(grade: string): string {
  if (grade === 'A') return 'border-[#10b981]/50 bg-[#10b981]/15 text-[#6ee7b7]';
  if (grade === 'B') return 'border-[#38bdf8]/40 bg-[#38bdf8]/10 text-[#7dd3fc]';
  if (grade === 'C') return 'border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#fcd34d]';
  return 'border-[#ef4444]/40 bg-[#ef4444]/10 text-[#fca5a5]';
}

export default async function DomainReportPage(props: {
  params: Promise<{ domain: string }>;
}) {
  const { domain: raw } = await props.params;
  const [{ domain, entry, source }, visibilityReport] = await Promise.all([
    resolveDomainReport(raw),
    getCachedVisibilityReport(decodeURIComponent(raw))
  ]);
  const badgeUrl = `https://okship.vyrakit.com/api/v1/badge/domain/${domain}.svg`;
  const reportUrl = `https://okship.vyrakit.com/report/${domain}`;
  const badgeMarkdown = `[![okship AI Ready](${badgeUrl})](${reportUrl})`;

  if (!entry) {
    return (
      <div className="min-h-screen bg-[#0b0d10] console-grid">
        <SiteHeader />
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-8">
            <div className="font-mono-tabular text-xs text-[#10b981]">● ON-DEMAND AUDIT · {domain}</div>
            <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
              {domain} has not been indexed yet
            </h1>
            <p className="mt-2 text-sm text-[#98a1b0]">
              Click below to run all 23 deterministic HTTP checks (<code className="font-mono-tabular text-white">/llms.txt</code>, <code className="font-mono-tabular text-white">Accept: text/markdown</code>, JSON-LD, security headers, SEO, and MoR compliance) against <code className="font-mono-tabular text-white">https://{domain}</code> right now.
            </p>
            <div className="mt-6">
              <ReportActionsClient
                domain={domain}
                targetUrl={`https://${domain}`}
                fixPrompt=""
                badgeMarkdown={badgeMarkdown}
                shareTweet={`Benchmarking ${domain} on the 2026 AI Discoverability & SaaS Launch Index: ${reportUrl}`}
                autoAuditOnMount
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const rankIndex = LEADERBOARD_ENTRIES.findIndex((e) => getLeaderboardDomain(e) === domain);
  const rank = rankIndex >= 0 ? rankIndex + 1 : null;
  const topGap = entry.failing_checks[0]?.title;
  const fixFiles =
    entry.failing_checks.length > 0
      ? generateLaunchFiles({
          brand: entry.name,
          domain
        })
      : undefined;
  const shareTweet = `${entry.name}${entry.handle ? ` (${entry.handle})` : ''} scored ${entry.score}/100 (Grade ${entry.grade}) on the 2026 AI Discoverability & SaaS Launch Index (AI Discovery ${entry.category_scores.ai_discovery.earned}/25).${topGap ? ` Top gap: ${topGap}.` : ' Passed all 23 checks.'}\n\nFull report & 1-click AI fix files: ${reportUrl}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: {
      '@type': 'WebSite',
      name: entry.name,
      url: entry.url
    },
    author: {
      '@type': 'Organization',
      name: 'okship',
      url: 'https://okship.vyrakit.com'
    },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: entry.score,
      bestRating: 100,
      worstRating: 0
    },
    reviewBody: `${entry.name} (${domain}) passed ${entry.passed_count}/${entry.total_checks} deterministic launch & AI discoverability checks (AI Discovery ${entry.category_scores.ai_discovery.earned}/25).`
  };

  const peers = LEADERBOARD_ENTRIES.filter(
    (e) => e.category === entry.category && getLeaderboardDomain(e) !== domain
  ).slice(0, 6);

  return (
    <div className="min-h-screen bg-[#0b0d10] console-grid">
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#98a1b0]">
          <Link href="/leaderboard" className="font-mono-tabular hover:text-white">
            ← Back to {LEADERBOARD_ENTRIES.length}-Site Leaderboard
          </Link>
          <span className="font-mono-tabular text-[#667085]">
            {source === 'live' ? 'Live cached audit' : 'US MCP benchmark'} · Checked {entry.checked_at.slice(0, 10)}
          </span>
        </div>

        {/* Hero Score Card */}
        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {rank && (
                  <span className="rounded-full border border-[#232832] bg-[#0b0d10] px-2.5 py-0.5 font-mono-tabular text-xs text-[#10b981]">
                    Rank #{rank} of {LEADERBOARD_ENTRIES.length}
                  </span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/v1/badge/domain/${domain}.svg`}
                  alt={`${entry.name} AI Ready score badge`}
                  className="h-[22px]"
                />
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {entry.name} — AI Discoverability &amp; Launch Audit
              </h1>
              <p className="mt-1 font-mono-tabular text-xs text-[#98a1b0]">
                Target: <a href={entry.url} target="_blank" rel="noreferrer" className="text-[#6ee7b7] hover:underline">{entry.final_url}</a>
              </p>
            </div>

            <div className={`rounded-2xl border px-5 py-4 text-center ${gradeBadgeClass(entry.grade)}`}>
              <div className="font-mono-tabular text-4xl font-bold">{entry.score}</div>
              <div className="mt-0.5 font-mono-tabular text-xs uppercase">
                Grade {entry.grade} · {entry.passed_count}/{entry.total_checks} checks
              </div>
            </div>
          </div>

          {/* 6 Category Bars */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(
              [
                ['AI Discovery', entry.category_scores.ai_discovery],
                ['Security', entry.category_scores.security],
                ['SEO', entry.category_scores.seo],
                ['Compliance', entry.category_scores.compliance],
                ['Social Cards', entry.category_scores.social],
                ['Performance', entry.category_scores.performance]
              ] as const
            ).map(([label, sc]) => (
              <div key={label} className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3">
                <div className="text-[11px] text-[#98a1b0]">{label}</div>
                <div className="mt-1 font-mono-tabular text-lg font-semibold text-white">
                  {sc.earned}<span className="text-xs text-[#667085]">/{sc.possible}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Key Signal Pills */}
          <div className="mt-5 flex flex-wrap gap-2 font-mono-tabular text-xs">
            {(
              [
                ['/llms.txt', entry.has_llms_txt],
                ['Accept: text/markdown', entry.has_markdown],
                ['JSON-LD Schema', entry.has_jsonld],
                ['AI Crawlers Allowed', entry.allows_ai_bots],
                ['Security Headers', entry.has_sec_headers],
                ['/refund Policy', entry.has_refund]
              ] as const
            ).map(([label, ok]) => (
              <span
                key={label}
                className={`rounded-lg border px-2.5 py-1 ${
                  ok
                    ? 'border-[#10b981]/35 bg-[#10b981]/10 text-[#6ee7b7]'
                    : 'border-[#ef4444]/35 bg-[#ef4444]/10 text-[#fca5a5]'
                }`}
              >
                {ok ? '✓' : '✕'} {label}
              </span>
            ))}
          </div>

          <div className="mt-6 border-t border-[#1d222c] pt-5">
            <ReportActionsClient
              domain={domain}
              targetUrl={entry.url}
              fixPrompt={entry.fix_prompt}
              badgeMarkdown={badgeMarkdown}
              shareTweet={shareTweet}
              fixFiles={fixFiles}
            />
          </div>
        </section>

        {/* Live AI Search Visibility & Competitor Radar */}
        <VisibilityRadarPanel
          domain={domain}
          targetUrl={entry.url}
          initialReport={visibilityReport}
        />

        {/* Failing Checks & Actionable Fixes */}
        <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-6">
          <h2 className="text-lg font-semibold text-white">
            {entry.failing_checks.length === 0
              ? `All ${entry.total_checks} Deterministic Checks Passed`
              : `${entry.failing_checks.length} Actionable Launch & AI-Readiness Gaps`}
          </h2>
          {entry.failing_checks.length === 0 ? (
            <p className="mt-2 text-sm text-[#6ee7b7]">
              ✓ {entry.name} passed every check across security headers, SEO metadata, AI discovery (/llms.txt, Markdown negotiation, JSON-LD, AI bots), social cards, compliance policies, and HTML payload size.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {entry.failing_checks.map((fc) => (
                <div key={fc.id} className="rounded-xl border border-[#232832] bg-[#0b0d10] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{fc.title}</span>
                    <span className="rounded bg-[#ef4444]/15 px-2 py-0.5 font-mono-tabular text-[11px] text-[#fca5a5]">
                      up to -{fc.weight} pts
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono-tabular text-[11px] text-[#98a1b0]">
                    Observed: {fc.evidence}
                  </div>
                  <div className="mt-2 text-[#6ee7b7]">Fix: {fc.fix}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* README Badge & CLI Fix Box */}
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <h2 className="text-base font-semibold text-white">Embed Live Score Badge in README.md</h2>
            <p className="mt-1 text-xs text-[#98a1b0]">
              Auto-updates whenever you re-run <code className="font-mono-tabular text-white">npx okship-hq/cli audit</code> or click Re-audit Live.
            </p>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-[#232832] bg-[#0b0d10] p-3 font-mono-tabular text-[11px] text-[#d4d4d8]">
              {badgeMarkdown}
            </pre>
          </div>

          <div className="rounded-2xl border border-[#10b981]/40 bg-[#111419] p-6">
            <div className="font-mono-tabular text-xs text-[#10b981]">AUTO-FIX OR START AT 100/100</div>
            <h2 className="mt-1 text-base font-semibold text-white">
              Fix missing launch files or scaffold a 100/100 AI SaaS
            </h2>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-[#232832] bg-[#0b0d10] p-3 font-mono-tabular text-[11px] text-[#6ee7b7]">
{`# Audit & auto-generate llms.txt + robots.txt + legal pages
npx okship-hq/cli audit --url ${entry.url}

# Or scaffold a full 9-module Next.js 16 AI SaaS (MIT free)
npx okship-hq/cli init my-saas --stack ai-saas`}
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href="https://okship-showcase.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[#10b981] px-3 py-1.5 text-xs font-semibold text-[#052e16]"
              >
                See Live 100/100 App ↗
              </a>
              <Link
                href="/vs/shipfast"
                className="rounded-lg border border-[#232832] px-3 py-1.5 text-xs text-white hover:border-[#10b981]"
              >
                okship vs ShipFast →
              </Link>
            </div>
          </div>
        </section>

        {/* Peer Comparison Links (Internal SEO Graph) */}
        {peers.length > 0 && (
          <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <h2 className="text-sm font-semibold text-white">Compare Similar Audited Sites</h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {peers.map((p) => {
                const pd = getLeaderboardDomain(p);
                return (
                  <Link
                    key={p.url}
                    href={`/report/${pd}`}
                    className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#0b0d10] px-3.5 py-2.5 text-xs transition hover:border-[#10b981]"
                  >
                    <span className="font-medium text-white">{p.name}</span>
                    <span className="font-mono-tabular text-[#6ee7b7]">
                      {p.score}/100 ({p.grade})
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

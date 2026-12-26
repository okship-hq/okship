import { ImageResponse } from 'next/og';
import {
  findLeaderboardEntryByDomain,
  getLeaderboardDomain
} from '@/lib/leaderboard-data';
import {
  extractDomainSlug,
  getCachedVisibilityReport,
  getLatestAuditByDomain
} from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function gradeColors(grade: string): { border: string; bg: string; text: string } {
  if (grade === 'A') return { border: '#10b981', bg: '#052e16', text: '#6ee7b7' };
  if (grade === 'B') return { border: '#38bdf8', bg: '#082f49', text: '#7dd3fc' };
  if (grade === 'C') return { border: '#f59e0b', bg: '#451a03', text: '#fcd34d' };
  return { border: '#ef4444', bg: '#450a0a', text: '#fca5a5' };
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ domain: string }> }
) {
  const { domain: raw } = await context.params;
  const domain = extractDomainSlug(decodeURIComponent(raw).replace(/\.png$/i, '')) || 'example.com';

  const [vis, liveAudit] = await Promise.all([
    getCachedVisibilityReport(domain),
    getLatestAuditByDomain(domain)
  ]);
  const indexed = findLeaderboardEntryByDomain(domain);

  const brand = vis?.brand || indexed?.name || domain;
  const techScore = vis?.technical_audit.score ?? liveAudit?.score ?? indexed?.score ?? null;
  const techGrade = vis?.technical_audit.grade ?? liveAudit?.grade ?? indexed?.grade ?? 'C';
  const aiDiscEarned =
    vis?.technical_audit.category_scores.ai_discovery.earned ??
    liveAudit?.result.category_scores.ai_discovery.earned ??
    indexed?.category_scores.ai_discovery.earned ??
    null;

  const visScore = vis?.visibility_score ?? null;
  const visGrade = vis?.visibility_grade ?? techGrade;

  const primaryScore = visScore ?? techScore;
  const primaryGrade = visScore !== null ? visGrade : techGrade;
  const primaryLabel = visScore !== null ? 'AI VISIBILITY SCORE' : 'LAUNCH & AI SCORE';
  const tone = gradeColors(primaryGrade);

  const competitors = (vis?.top_competitors ?? []).slice(0, 4).map((c) => c.name);
  const failingTitles = (
    vis?.technical_audit.checks.filter((c) => !c.pass).map((c) => c.title) ??
    liveAudit?.result.checks.filter((c) => !c.pass).map((c) => c.title) ??
    indexed?.failing_checks.map((c) => c.title) ??
    []
  ).slice(0, 3);

  const hnMentions = vis?.external_authority.hacker_news.domain_mentions ?? null;
  const ghRepos = vis?.external_authority.github.domain_repos ?? null;
  const rankIdx = indexed
    ? -1
    : -1;
  void rankIdx;
  void getLeaderboardDomain;

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0b0d10',
          color: '#f4f4f5',
          padding: '48px 56px',
          fontFamily: 'system-ui, sans-serif'
        }}
      >
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                backgroundColor: '#10b981'
              }}
            />
            <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>okship</span>
            <span
              style={{
                fontSize: 16,
                color: '#10b981',
                border: '1px solid #10b981',
                borderRadius: 999,
                padding: '4px 14px',
                marginLeft: 6
              }}
            >
              LIVE AI VISIBILITY &amp; LAUNCH REPORT
            </span>
          </div>
          <span
            style={{
              fontSize: 18,
              color: '#98a1b0',
              fontFamily: 'monospace'
            }}
          >
            {domain}
          </span>
        </div>

        {/* Center Hero + Score Tiles */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 36 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 14 }}>
            <div
              style={{
                fontSize: 54,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: '-0.03em',
                color: '#ffffff'
              }}
            >
              {brand.slice(0, 28)}
            </div>
            <div style={{ fontSize: 22, color: '#98a1b0', lineHeight: 1.35 }}>
              {visScore !== null
                ? `Buyer query: "${vis!.buyer_query.slice(0, 74)}"`
                : `23-check AI Discoverability, /llms.txt, Security & Compliance Audit`}
            </div>

            {/* Sub-metrics row */}
            <div style={{ display: 'flex', gap: 14, marginTop: 6, flexWrap: 'wrap' }}>
              {techScore !== null && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: '#111419',
                    border: '1px solid #232832',
                    borderRadius: 12,
                    padding: '8px 14px',
                    fontSize: 17,
                    fontFamily: 'monospace'
                  }}
                >
                  <span style={{ color: '#98a1b0' }}>Tech Audit:</span>
                  <span style={{ color: '#ffffff', fontWeight: 700 }}>
                    {techScore}/100 ({techGrade})
                  </span>
                </div>
              )}
              {aiDiscEarned !== null && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: '#111419',
                    border: '1px solid #232832',
                    borderRadius: 12,
                    padding: '8px 14px',
                    fontSize: 17,
                    fontFamily: 'monospace'
                  }}
                >
                  <span style={{ color: '#98a1b0' }}>AI Discovery:</span>
                  <span style={{ color: aiDiscEarned >= 20 ? '#6ee7b7' : '#fcd34d', fontWeight: 700 }}>
                    {aiDiscEarned}/25
                  </span>
                </div>
              )}
              {hnMentions !== null && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    backgroundColor: '#111419',
                    border: '1px solid #232832',
                    borderRadius: 12,
                    padding: '8px 14px',
                    fontSize: 17,
                    fontFamily: 'monospace'
                  }}
                >
                  <span style={{ color: '#98a1b0' }}>HN / GH:</span>
                  <span style={{ color: '#ffffff', fontWeight: 700 }}>
                    {hnMentions} / {ghRepos ?? 0}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Giant Score Tile */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: 260,
              height: 230,
              borderRadius: 24,
              border: `3px solid ${tone.border}`,
              backgroundColor: tone.bg,
              padding: 20
            }}
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: tone.text,
                letterSpacing: '0.06em',
                fontFamily: 'monospace'
              }}
            >
              {primaryLabel}
            </span>
            <span
              style={{
                fontSize: 92,
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.05,
                marginTop: 6,
                fontFamily: 'monospace'
              }}
            >
              {primaryScore !== null ? primaryScore : '—'}
            </span>
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: tone.text,
                marginTop: 4,
                fontFamily: 'monospace'
              }}
            >
              {primaryScore !== null ? `GRADE ${primaryGrade} · /100` : 'ON-DEMAND'}
            </span>
          </div>
        </div>

        {/* Competitors or Gaps Strip */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            backgroundColor: '#111419',
            border: '1px solid #232832',
            borderRadius: 16,
            padding: '16px 22px'
          }}
        >
          {competitors.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 16, color: '#fcd34d', fontWeight: 700, fontFamily: 'monospace' }}>
                COMPETITORS SURFACED:
              </span>
              {competitors.map((c) => (
                <span
                  key={c}
                  style={{
                    fontSize: 16,
                    color: '#f4f4f5',
                    backgroundColor: '#1a1f29',
                    border: '1px solid #3f4654',
                    borderRadius: 8,
                    padding: '4px 12px',
                    fontFamily: 'monospace'
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          ) : failingTitles.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 16, color: '#fca5a5', fontWeight: 700, fontFamily: 'monospace' }}>
                TOP GAPS FOUND:
              </span>
              {failingTitles.map((g) => (
                <span
                  key={g}
                  style={{
                    fontSize: 16,
                    color: '#fca5a5',
                    backgroundColor: '#2a1215',
                    border: '1px solid #7f1d1d',
                    borderRadius: 8,
                    padding: '4px 12px',
                    fontFamily: 'monospace'
                  }}
                >
                  ✕ {g}
                </span>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 17, color: '#6ee7b7', fontFamily: 'monospace' }}>
              ✓ Ready for live AI Search Visibility, HN/GitHub citation &amp; 23-check launch audit
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 17,
            color: '#98a1b0',
            fontFamily: 'monospace'
          }}
        >
          <span style={{ color: '#6ee7b7' }}>● Free 1-Click Cursor Fix Prompt + 7 Custom Fix Files</span>
          <span>okship.vyrakit.com/report/{domain}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'cache-control': 'public, s-maxage=300, stale-while-revalidate=600'
      }
    }
  );
}

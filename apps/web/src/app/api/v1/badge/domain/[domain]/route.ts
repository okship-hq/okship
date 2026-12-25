import { NextRequest, NextResponse } from 'next/server';
import { findLeaderboardEntryByDomain } from '@/lib/leaderboard-data';
import { extractDomainSlug, getLatestAuditByDomain, recordTelemetryEvent } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function badgeSvg(label: string, value: string, color: string, textColor: string): string {
  const esc = (s: string) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const lw = Math.round(Math.max(82, label.length * 6.8 + 16));
  const vw = Math.round(Math.max(62, value.length * 7.2 + 16));
  const total = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="22" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <title>${esc(label)}: ${esc(value)}</title>
  <rect width="${lw}" height="22" rx="4" fill="#111419"/>
  <rect x="${lw}" width="${vw}" height="22" rx="4" fill="${color}"/>
  <rect x="${lw}" width="4" height="22" fill="${color}"/>
  <g fill="#f4f4f5" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600">
    <text x="${lw / 2}" y="15">${esc(label)}</text>
    <text x="${lw + vw / 2}" y="15" fill="${textColor}">${esc(value)}</text>
  </g>
</svg>`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ domain: string }> }
) {
  const { domain: rawParam } = await context.params;
  const cleaned = extractDomainSlug(rawParam.replace(/\.svg$/i, ''));

  void recordTelemetryEvent({
    kind: 'badge',
    path: `/badge/${cleaned || 'unknown'}`,
    referer: req.headers.get('referer'),
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent')
  });

  const live = cleaned ? await getLatestAuditByDomain(cleaned) : null;
  const indexed = cleaned ? findLeaderboardEntryByDomain(cleaned) : null;

  const score = live?.score ?? indexed?.score ?? null;
  const grade = live?.grade ?? indexed?.grade ?? null;

  if (score === null || !grade) {
    return new NextResponse(badgeSvg('okship AI Ready', 'audit free →', '#232832', '#f4f4f5'), {
      status: 200,
      headers: {
        'content-type': 'image/svg+xml; charset=utf-8',
        'cache-control': 'public, max-age=120'
      }
    });
  }

  const color = score >= 90 ? '#10b981' : score >= 75 ? '#38bdf8' : score >= 65 ? '#f59e0b' : '#ef4444';
  const textColor = score >= 65 ? '#052e16' : '#ffffff';
  const svg = badgeSvg('okship AI Ready', `${score}/100 · ${grade}`, color, textColor);

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=300, stale-while-revalidate=600'
    }
  });
}

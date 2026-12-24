import { NextRequest, NextResponse } from 'next/server';
import { getAuditById } from '@/lib/store';

export const dynamic = 'force-dynamic';

function badgeSvg(label: string, value: string, color: string): string {
  const esc = (s: string) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const lw = Math.max(76, label.length * 6.8 + 16);
  const vw = Math.max(54, value.length * 7.2 + 16);
  const total = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="22" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <rect width="${lw}" height="22" rx="4" fill="#111419"/>
  <rect x="${lw}" width="${vw}" height="22" rx="4" fill="${color}"/>
  <rect x="${lw}" width="4" height="22" fill="${color}"/>
  <g fill="#f4f4f5" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600">
    <text x="${lw / 2}" y="15">${esc(label)}</text>
    <text x="${lw + vw / 2}" y="15" fill="#052e16">${esc(value)}</text>
  </g>
</svg>`;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id.replace(/\.svg$/i, '');
  const rec = await getAuditById(cleanId);

  if (!rec) {
    return new NextResponse(badgeSvg('okship audit', 'not found', '#98a1b0'), {
      status: 404,
      headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'no-store' }
    });
  }

  const color = rec.score >= 85 ? '#10b981' : rec.score >= 65 ? '#f59e0b' : '#ef4444';
  const svg = badgeSvg('okship audit', `${rec.score}/${rec.grade}`, color);
  return new NextResponse(svg, {
    status: 200,
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=300'
    }
  });
}

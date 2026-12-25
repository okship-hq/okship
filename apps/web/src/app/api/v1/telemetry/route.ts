import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, recordTelemetryEvent } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const rl = await checkRateLimit(`tel:${ip}`, 180, 60_000);
  if (!rl.allowed) {
    return new NextResponse(null, { status: 204 });
  }

  let path = '/';
  let referer = '';
  try {
    const body = (await req.json()) as { path?: string; referer?: string };
    if (typeof body?.path === 'string') path = body.path.slice(0, 120);
    if (typeof body?.referer === 'string') referer = body.referer.slice(0, 300);
  } catch {
    // ignore malformed beacon
  }

  await recordTelemetryEvent({
    kind: 'pageview',
    path,
    referer: referer || req.headers.get('referer'),
    ip,
    ua: req.headers.get('user-agent')
  });

  return new NextResponse(null, { status: 204 });
}

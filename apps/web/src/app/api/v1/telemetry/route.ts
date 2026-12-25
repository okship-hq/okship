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

  let kind: 'pageview' | 'cli' = 'pageview';
  let path = '/';
  let referer = '';
  let cliCommand = '';
  let clientId = '';
  try {
    const body = (await req.json()) as {
      kind?: string;
      path?: string;
      referer?: string;
      command?: string;
      client_id?: string;
    };
    if (body?.kind === 'cli' && typeof body?.command === 'string') {
      kind = 'cli';
      cliCommand = body.command.trim().slice(0, 40);
      path = `cli:${cliCommand}`;
      if (typeof body.client_id === 'string') {
        clientId = body.client_id.replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
      }
    } else {
      if (typeof body?.path === 'string') path = body.path.slice(0, 120);
      if (typeof body?.referer === 'string') referer = body.referer.slice(0, 300);
    }
  } catch {
    // ignore malformed beacon
  }

  await recordTelemetryEvent({
    kind,
    path,
    referer: referer || req.headers.get('referer'),
    ip,
    ua: req.headers.get('user-agent'),
    tool: cliCommand ? `cli:${cliCommand}` : undefined,
    clientId: clientId || undefined
  });

  return new NextResponse(null, { status: 204 });
}

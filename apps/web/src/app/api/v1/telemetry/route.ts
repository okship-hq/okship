import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, recordTelemetryEvent, type TelemetryEventKind } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const rl = await checkRateLimit(`tel:${ip}`, 180, 60_000);
  if (!rl.allowed) {
    return new NextResponse(null, { status: 204 });
  }

  let kind: TelemetryEventKind = 'pageview';
  let path = '/';
  let referer = '';
  let toolName: string | undefined;
  let targetHint: string | undefined;
  let clientId: string | undefined;
  try {
    const body = (await req.json()) as {
      kind?: string;
      path?: string;
      referer?: string;
      command?: string;
      client_id?: string;
      action?: string;
      target?: string;
    };
    if (body?.kind === 'cli' && typeof body?.command === 'string') {
      kind = 'cli';
      const cliCommand = body.command.trim().slice(0, 40);
      path = `cli:${cliCommand}`;
      toolName = `cli:${cliCommand}`;
      if (typeof body.client_id === 'string') {
        clientId = body.client_id.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || undefined;
      }
    } else if (body?.kind === 'action' && typeof body?.action === 'string') {
      kind = 'action';
      const act = body.action.replace(/[^a-z0-9_:-]/gi, '').slice(0, 40);
      if (typeof body?.path === 'string') path = body.path.slice(0, 120);
      if (typeof body?.referer === 'string') referer = body.referer.slice(0, 300);
      toolName = `act:${act}`;
      if (typeof body?.target === 'string' && body.target.trim()) {
        targetHint = body.target.trim().slice(0, 40);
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
    tool: toolName,
    targetHint,
    clientId
  });

  return new NextResponse(null, { status: 204 });
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { createCloudGate, listGatesForUser, recordTelemetryEvent, verifyDeviceToken } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateGateSchema = z.object({
  type: z.enum(['auth', 'confirm', 'input', 'payment']),
  provider: z.string().min(1).max(64),
  title: z.string().min(1).max(160),
  reason: z.string().min(1).max(600),
  risk: z.enum(['low', 'medium', 'high']),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  return NextResponse.json({ gates: await listGatesForUser(user.id) });
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const device = bearer ? await verifyDeviceToken(bearer) : null;
  const user = device ? null : await getSessionUser();

  if (!device && !user) {
    return NextResponse.json({ error: 'Device bearer token or human session required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  const parsed = CreateGateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid gate payload.', details: parsed.error.flatten() }, { status: 400 });
  }

  const gate = await createCloudGate({
    userId: device?.user_id ?? user?.id ?? null,
    deviceId: device?.id ?? null,
    ...parsed.data,
    origin: req.nextUrl.origin
  });
  void recordTelemetryEvent({
    kind: 'action',
    path: `/approve/${gate.id}`,
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent'),
    tool: 'gate:cloud_approval',
    targetHint: parsed.data.provider
  });

  return NextResponse.json(
    {
      ...gate,
      wait_cmd: `okship wait ${gate.id} --json`,
      resume_cmd: 'okship resume --json',
      agent_instruction:
        'STOP and show cloud_url to the user verbatim FIRST. Wait for the user to reply or confirm they opened it before running wait_cmd — do NOT block on wait in the same turn. Never ask the user to paste credentials in chat.'
    },
    { status: 201 }
  );
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { addToWaitlist, recordTelemetryEvent } from '@/lib/store';

const WaitlistSchema = z.object({
  email: z.string().email(),
  use_case: z.string().max(400).optional(),
  will_pay: z.enum(['yes', 'maybe', 'no']).optional(),
  source: z.string().max(64).optional()
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = WaitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
  }
  const entry = await addToWaitlist(
    parsed.data.email,
    parsed.data.use_case,
    parsed.data.source,
    parsed.data.will_pay
  );
  void recordTelemetryEvent({
    kind: 'action',
    path: '/pricing',
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent'),
    tool: 'conv:waitlist_signup',
    targetHint: parsed.data.source || 'pricing'
  });
  return NextResponse.json({ ok: true, id: entry.id, email: entry.email }, { status: 201 });
}

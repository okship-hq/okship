import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { decideGate, getGateById } from '@/lib/store';

const DecisionSchema = z.object({
  decision: z.enum(['approved', 'denied']),
  note: z.string().max(400).optional()
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Human web session required to approve or deny gates.' }, { status: 401 });
  }
  const { id } = await context.params;
  const existing = await getGateById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Gate not found.' }, { status: 404 });
  }
  if (existing.user_id && existing.user_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = DecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Decision must be approved or denied.' }, { status: 400 });
  }

  const updated = await decideGate(id, parsed.data.decision, user.id, parsed.data.note);
  return NextResponse.json(updated);
}

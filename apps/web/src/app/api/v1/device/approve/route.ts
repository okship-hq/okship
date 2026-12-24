import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { approveDeviceByUserCode } from '@/lib/store';

const Schema = z.object({
  user_code: z.string().min(3).max(16)
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in first to link a CLI device.' }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter the code displayed by your CLI (e.g. QK7-M2P).' }, { status: 400 });
  }
  const device = await approveDeviceByUserCode(parsed.data.user_code, user.id);
  if (!device) {
    return NextResponse.json({ error: 'Code not found, already used, or expired.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, device_id: device.id, name: device.name });
}

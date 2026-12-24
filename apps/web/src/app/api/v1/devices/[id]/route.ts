import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { revokeDevice } from '@/lib/store';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await revokeDevice(user.id, id);
  if (!ok) {
    return NextResponse.json({ error: 'Device not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, revoked: id });
}

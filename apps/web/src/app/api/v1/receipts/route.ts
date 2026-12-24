import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { listReceiptsForUser } from '@/lib/store';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }
  return NextResponse.json({ receipts: await listReceiptsForUser(user.id) });
}

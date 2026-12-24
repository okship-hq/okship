import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { COOKIE_NAME, getSessionUser, isBetaEmailLoginAllowed, signSession } from '@/lib/auth';
import { upsertUserByEmail } from '@/lib/store';

const SignInSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(80).optional()
});

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function POST(req: NextRequest) {
  if (!isBetaEmailLoginAllowed()) {
    return NextResponse.json(
      { error: 'Passwordless email login is disabled in production. Use GitHub or Google OAuth.' },
      { status: 403 }
    );
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = SignInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Provide a valid email.' }, { status: 400 });
  }
  const user = await upsertUserByEmail(parsed.data.email, parsed.data.name);
  const res = NextResponse.json({ user });
  res.cookies.set(COOKIE_NAME, signSession(user.id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}

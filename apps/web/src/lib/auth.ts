import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { getBetterAuth, isGitHubOAuthConfigured, isGoogleOAuthConfigured } from './better-auth';
import { getUserById, upsertUserByEmail, type StoredUser } from './store';

const COOKIE_NAME = 'okship_session';
const DEV_FALLBACK_SECRET = crypto.createHash('sha256').update(process.cwd() + ':okship-dev').digest('hex');

function secret(): string {
  return process.env.SESSION_SECRET || DEV_FALLBACK_SECRET;
}

export function isBetaEmailLoginAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_EMAIL_BETA_LOGIN === '1';
}

export function signSession(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySession(raw: string | undefined): string | null {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { uid?: string };
    return parsed.uid ?? null;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<StoredUser | null> {
  // 1. Prefer Better Auth session when OAuth is configured in production
  if (isGitHubOAuthConfigured() || isGoogleOAuthConfigured()) {
    try {
      const session = await getBetterAuth().api.getSession({ headers: await headers() });
      if (session?.user?.email) {
        return await upsertUserByEmail(session.user.email, session.user.name || undefined);
      }
    } catch {
      // fall through to local cookie check
    }
  }

  // 2. Signed local/beta session cookie
  const jar = await cookies();
  const uid = verifySession(jar.get(COOKIE_NAME)?.value);
  if (!uid) return null;
  return await getUserById(uid);
}

export { COOKIE_NAME };

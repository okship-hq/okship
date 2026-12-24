import { NextResponse } from 'next/server';
import { toNextJsHandler } from 'better-auth/next-js';
import { getBetterAuth, isGitHubOAuthConfigured, isGoogleOAuthConfigured } from '@/lib/better-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function notConfigured() {
  return NextResponse.json(
    {
      error: 'OAuth not configured yet. Set BETTER_AUTH_SECRET, DATABASE_URL, and GITHUB_CLIENT_ID/SECRET (or GOOGLE_CLIENT_ID/SECRET).'
    },
    { status: 503 }
  );
}

export async function GET(req: Request) {
  if (!isGitHubOAuthConfigured() && !isGoogleOAuthConfigured()) return notConfigured();
  const { GET: handler } = toNextJsHandler(getBetterAuth());
  return handler(req);
}

export async function POST(req: Request) {
  if (!isGitHubOAuthConfigured() && !isGoogleOAuthConfigured()) return notConfigured();
  const { POST: handler } = toNextJsHandler(getBetterAuth());
  return handler(req);
}

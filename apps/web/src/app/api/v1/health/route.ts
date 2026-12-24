import { NextResponse } from 'next/server';
import { hasDatabaseUrl } from '@/db';
import { isGitHubOAuthConfigured, isGoogleOAuthConfigured } from '@/lib/better-auth';
import { getStorageBackend } from '@/lib/store';

export function GET() {
  const storage = hasDatabaseUrl() ? 'neon-postgres' : getStorageBackend();
  return NextResponse.json({
    status: 'ok',
    service: 'okship-web',
    protocol_version: '1',
    beta: true,
    storage,
    oauth: {
      github: isGitHubOAuthConfigured(),
      google: isGoogleOAuthConfigured()
    },
    ts: new Date().toISOString()
  });
}

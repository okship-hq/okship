import { NextResponse } from 'next/server';
import { hasDatabaseUrl } from '@/db';
import { isGitHubOAuthConfigured, isGoogleOAuthConfigured } from '@/lib/better-auth';

export function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'okship-web',
    protocol_version: '1',
    beta: true,
    storage: hasDatabaseUrl() ? 'neon-postgres' : 'local-file',
    oauth: {
      github: isGitHubOAuthConfigured(),
      google: isGoogleOAuthConfigured()
    },
    ts: new Date().toISOString()
  });
}

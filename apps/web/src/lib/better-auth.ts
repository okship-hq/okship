import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getDb } from '@/db';
import * as schema from '@/db/schema';

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID &&
      process.env.GITHUB_CLIENT_SECRET &&
      process.env.BETTER_AUTH_SECRET
  );
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.BETTER_AUTH_SECRET
  );
}

export function createBetterAuth() {
  const db = getDb();
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET || 'dev-only-change-in-production-32bytes',
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
    database: db ? drizzleAdapter(db, { provider: 'pg', schema }) : undefined,
    emailAndPassword: {
      enabled: process.env.ALLOW_EMAIL_BETA_LOGIN === '1' || process.env.NODE_ENV !== 'production'
    },
    socialProviders: {
      ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
        ? {
            github: {
              clientId: process.env.GITHUB_CLIENT_ID,
              clientSecret: process.env.GITHUB_CLIENT_SECRET
            }
          }
        : {}),
      ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET
            }
          }
        : {})
    }
  });
}

let cachedAuth: ReturnType<typeof createBetterAuth> | null = null;
export function getBetterAuth() {
  if (!cachedAuth) cachedAuth = createBetterAuth();
  return cachedAuth;
}

import { SiteHeader } from '@/components/SiteHeader';
import { ConsoleClient } from '@/components/ConsoleClient';
import { getSessionUser, isBetaEmailLoginAllowed } from '@/lib/auth';
import { isGitHubOAuthConfigured, isGoogleOAuthConfigured } from '@/lib/better-auth';
import { listDevicesForUser, listGatesForUser, listReceiptsForUser } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function ConsolePage() {
  const user = await getSessionUser();
  const gates = user ? await listGatesForUser(user.id) : [];
  const devices = user ? await listDevicesForUser(user.id) : [];
  const receipts = user ? await listReceiptsForUser(user.id) : [];

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-white">Console</h1>
          <p className="mt-1 text-sm text-[#98a1b0]">
            Approvals inbox, linked CLI devices &amp; tokens, and immutable receipts.
          </p>
        </div>
        <ConsoleClient
          initialUser={user}
          initialGates={gates}
          initialDevices={devices}
          initialReceipts={receipts}
          githubOAuthEnabled={isGitHubOAuthConfigured()}
          googleOAuthEnabled={isGoogleOAuthConfigured()}
          emailBetaEnabled={isBetaEmailLoginAllowed()}
        />
      </main>
    </div>
  );
}

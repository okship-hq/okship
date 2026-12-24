import { SiteHeader } from '@/components/SiteHeader';
import { DeviceClient } from '@/components/DeviceClient';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DevicePage(props: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await props.searchParams;
  const user = await getSessionUser();

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="mb-6 text-center">
          <div className="font-mono-tabular text-xs text-[#f59e0b]">● RFC 8628 DEVICE FLOW</div>
          <h1 className="mt-2 text-2xl font-semibold text-white">Authorize CLI device</h1>
          <p className="mt-1 text-sm text-[#98a1b0]">
            Enter the code shown by <code className="font-mono-tabular text-white">okship login</code>.
          </p>
        </div>
        <DeviceClient initialCode={code ?? ''} signedInEmail={user?.email ?? null} />
      </main>
    </div>
  );
}

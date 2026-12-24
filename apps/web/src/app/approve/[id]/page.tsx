import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { ApproveClient } from '@/components/ApproveClient';
import { getSessionUser } from '@/lib/auth';
import { getGateById } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function ApprovePage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const gate = await getGateById(id);
  if (!gate) notFound();
  const user = await getSessionUser();

  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <ApproveClient initialGate={gate} signedIn={Boolean(user)} />
      </main>
    </div>
  );
}

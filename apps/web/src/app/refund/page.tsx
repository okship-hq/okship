import { SiteHeader } from '@/components/SiteHeader';

export default function RefundPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold text-white">Refund Policy</h1>
        <p className="mt-2 font-mono-tabular text-xs text-[#667085]">Last updated: December 24, 2026</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#d4d4d8]">
          <p>
            <strong>okship is currently free during beta</strong> — no payments are collected and no charges apply.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">Post-beta paid plans</h2>
          <p>
            When optional paid Pro or Cloud plans launch, one-time licenses and initial subscription payments will be eligible for a full refund within 14 days of purchase if the product does not meet your expectations.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">Contact</h2>
          <p>
            For any billing or refund inquiries, contact{' '}
            <a href="mailto:support@okship.vyrakit.com" className="text-[#10b981] hover:underline">support@okship.vyrakit.com</a>.
          </p>
        </div>
      </main>
    </div>
  );
}

import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { WaitlistForm } from '@/components/WaitlistForm';
import { PRICING_DATA } from '@/lib/content';

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-white">Free during beta</h1>
            <p className="mt-2 max-w-xl text-sm text-[#98a1b0]">
              Billing schemas, Paddle/Creem hooks, and exit codes <code className="font-mono-tabular text-white">21 / 40 / 41</code> are already defined. No card required today.
            </p>
          </div>
          <div className="flex gap-2 font-mono-tabular text-xs">
            <Link href="/pricing.json" className="rounded-md border border-[#232832] bg-[#111419] px-2.5 py-1 text-[#10b981]">
              pricing.json
            </Link>
            <Link href="/pricing.md" className="rounded-md border border-[#232832] bg-[#111419] px-2.5 py-1 text-[#98a1b0]">
              pricing.md
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {PRICING_DATA.tiers.map((tier) => (
            <div
              key={tier.id}
              className={`rounded-2xl border p-6 ${
                tier.id === 'free'
                  ? 'border-[#10b981]/50 bg-[#111419]'
                  : 'border-[#232832] bg-[#111419]'
              }`}
            >
              <div className="font-mono-tabular text-xs uppercase text-[#98a1b0]">{tier.billing}</div>
              <h2 className="mt-1 text-xl font-semibold text-white">{tier.name}</h2>
              <div className="mt-3 font-mono-tabular text-3xl font-semibold text-white">
                {tier.price_usd === 0 ? '$0' : 'TBA'}
              </div>
              <p className="mt-2 text-sm text-[#98a1b0]">{tier.summary}</p>
              <ul className="mt-5 space-y-2 text-xs text-[#d4d4d8]">
                {tier.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-[#10b981]">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-[#232832] bg-[#111419] p-6">
          <h3 className="text-lg font-semibold text-white">Get notified when Pro launches</h3>
          <p className="mt-1 mb-4 text-sm text-[#98a1b0]">
            Tell us what your agent needs next — auto-fix, Paddle/Stripe blueprints, or spend mandates.
          </p>
          <WaitlistForm />
        </div>
      </main>
    </div>
  );
}

import { SiteHeader } from '@/components/SiteHeader';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold text-white">Privacy Policy</h1>
        <p className="mt-2 font-mono-tabular text-xs text-[#667085]">Last updated: December 24, 2026</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#d4d4d8]">
          <p>
            <strong>okship</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) operates <code className="font-mono-tabular text-white">okship.vyrakit.com</code> and the open-source <code className="font-mono-tabular text-white">okship</code> CLI.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">1. Zero third-party secrets collected</h2>
          <p>
            The <code className="font-mono-tabular text-white">okship</code> CLI captures third-party tokens (GitHub, Vercel, Cloudflare) exclusively on a localhost form (<code className="font-mono-tabular text-white">127.0.0.1</code>) and stores them in your operating system keychain. They are never transmitted to okship servers or AI chat contexts.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">2. Data we process</h2>
          <p>
            We store only data you explicitly submit: waitlist emails and optional use cases, public audit URLs requested via <code className="font-mono-tabular text-white">/audit</code> or remote MCP, and optional cloud approval gate records and device metadata if you sign in via <code className="font-mono-tabular text-white">okship login</code>.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">3. Telemetry</h2>
          <p>
            CLI telemetry is strictly <strong>off</strong> by default. Opt in only via <code className="font-mono-tabular text-white">OKSHIP_TELEMETRY=1</code>.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">4. Deletion &amp; Contact</h2>
          <p>
            To delete your waitlist entry, device records, or account data, email{' '}
            <a href="mailto:support@okship.vyrakit.com" className="text-[#10b981] hover:underline">support@okship.vyrakit.com</a>.
          </p>
        </div>
      </main>
    </div>
  );
}

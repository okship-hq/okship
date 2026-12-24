import { SiteHeader } from '@/components/SiteHeader';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold text-white">Terms of Service</h1>
        <p className="mt-2 font-mono-tabular text-xs text-[#667085]">Last updated: December 24, 2026</p>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#d4d4d8]">
          <p>
            By accessing <code className="font-mono-tabular text-white">okship.vyrakit.com</code> or using the <code className="font-mono-tabular text-white">okship</code> CLI and MCP servers, you agree to these terms.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">1. Open-source license</h2>
          <p>
            The <code className="font-mono-tabular text-white">okship</code> CLI and core protocol are licensed under the MIT License.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">2. Human responsibility for approvals</h2>
          <p>
            You are responsible for reviewing and approving deployments, domain changes, and external actions executed by your AI agents via okship gates.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">3. Acceptable use</h2>
          <p>
            Do not use the remote audit service or MCP endpoint to scan private networks, harass third-party infrastructure, or bypass rate limits.
          </p>
          <h2 className="pt-2 text-lg font-medium text-white">4. Beta status &amp; Contact</h2>
          <p>
            During free beta, hosted services are provided &ldquo;as is&rdquo; without SLA warranties. Questions:{' '}
            <a href="mailto:support@okship.vyrakit.com" className="text-[#10b981] hover:underline">support@okship.vyrakit.com</a>.
          </p>
        </div>
      </main>
    </div>
  );
}

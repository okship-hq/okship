import { SiteHeader } from '@/components/SiteHeader';
import { AuditClient } from '@/components/AuditClient';

export default function AuditPage() {
  return (
    <div className="min-h-screen bg-[#0b0d10]">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="mb-8">
          <div className="mb-2 font-mono-tabular text-xs text-[#10b981]">
            ● ZERO-LLM · SAME ENGINE AS REMOTE MCP `audit_url`
          </div>
          <h1 className="text-3xl font-semibold text-white">Launch &amp; AI-Readiness Audit</h1>
          <p className="mt-2 text-sm text-[#98a1b0]">
            Deterministic 100-point check across security, SEO, AI discoverability (llms.txt, AI crawlers, JSON-LD, Markdown negotiation), social cards, MoR compliance, and performance. SSRF-protected.
          </p>
        </div>
        <AuditClient />
      </main>
    </div>
  );
}

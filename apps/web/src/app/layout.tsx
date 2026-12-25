import type { Metadata } from 'next';
import { TelemetryBeacon } from '@/components/TelemetryBeacon';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://okship.vyrakit.com'),
  title: 'okship — Agent-Native SaaS Launch Control Plane',
  description:
    'AI runs init, doctor, deploy, audit, and launch via CLI or MCP. Humans only approve auth, high-risk confirmations, and payments. Free during beta.',
  alternates: { canonical: 'https://okship.vyrakit.com/' },
  openGraph: {
    title: 'okship — AI Runs. Humans Approve.',
    description:
      'Agent-native SaaS launch control plane with CLI, stdio + remote MCP, SKILL.md, and zero-secrets-in-chat human gates.',
    url: 'https://okship.vyrakit.com',
    siteName: 'okship',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'okship — AI Runs. Humans Approve.',
    description:
      'CLI + MCP control plane built for Claude Code, Codex CLI, Cursor, Gemini CLI, and Antigravity.'
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'okship-hq',
        url: 'https://okship.vyrakit.com',
        sameAs: ['https://github.com/okship-hq/okship']
      },
      {
        '@type': 'SoftwareApplication',
        name: 'okship',
        url: 'https://okship.vyrakit.com',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'macOS, Linux, Windows',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description:
          'Agent-native SaaS launch control plane for AI coding agents with structured JSON envelopes, fixed exit codes, human approval gates, and deterministic SEO/GEO/compliance audits.'
      }
    ]
  };

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <TelemetryBeacon />
        {children}
      </body>
    </html>
  );
}

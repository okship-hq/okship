import type { Metadata } from 'next';
import { TelemetryBeacon } from '@/components/TelemetryBeacon';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://okship.vyrakit.com'),
  title: 'okship — AI Search Visibility Radar & Agent-Native Launch Control Plane',
  description:
    'Does AI recommend your product or your competitors? Measure real AI visibility, HN/GitHub/Wikidata citations & 23 launch checks, and get 1-click Cursor fix files. Free during beta.',
  alternates: { canonical: 'https://okship.vyrakit.com/' },
  openGraph: {
    title: 'okship — Does AI recommend your product? Or your competitors?',
    description:
      'Live AI Search Visibility Radar + 23-check AI discoverability & launch audit with 1-click Cursor fix files and remote MCP.',
    url: 'https://okship.vyrakit.com',
    siteName: 'okship',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'okship — Does AI recommend your product? Or your competitors?',
    description:
      'Free AI Search Visibility Radar + 23-check launch audit, real citations, competitor discovery & 1-click Cursor fix files.'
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

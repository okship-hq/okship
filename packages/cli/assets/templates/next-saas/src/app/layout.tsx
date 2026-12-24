import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://{{domain}}'),
  title: '{{brand}} — Fast, Verified SaaS',
  description: '{{brand}} helps teams move faster with reliable, AI-discoverable software.',
  alternates: { canonical: 'https://{{domain}}/' },
  openGraph: {
    title: '{{brand}}',
    description: '{{brand}} helps teams move faster with reliable, AI-discoverable software.',
    url: 'https://{{domain}}',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: '{{brand}}',
    description: '{{brand}} helps teams move faster with reliable, AI-discoverable software.'
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: '{{brand}}',
    url: 'https://{{domain}}',
    applicationCategory: 'WebApplication'
  };
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}

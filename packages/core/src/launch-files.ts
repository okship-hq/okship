import type { AuditResult } from '@okship/protocol';

export interface LaunchFilesInput {
  brand: string;
  domain: string;
  description?: string;
  contactEmail?: string;
}

export function normalizeDomainHost(domain: string): string {
  return domain
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();
}

export function generateLaunchFiles(input: LaunchFilesInput): Record<string, string> {
  const host = normalizeDomainHost(input.domain) || 'example.com';
  const brand = input.brand.trim() || host;
  const description =
    input.description?.trim() ||
    `${brand} is an AI-discoverable, production-ready web application.`;
  const contact = input.contactEmail?.trim() || `support@${host}`;

  return {
    'public/llms.txt': `# ${brand}

> ${description}

## Key Pages
- [Home](https://${host}/)
- [Pricing](https://${host}/pricing)
- [Privacy Policy](https://${host}/privacy)
- [Terms of Service](https://${host}/terms)
- [Refund Policy](https://${host}/refund)

## Contact
- Support: ${contact}
`,
    'public/robots.txt': `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: OAI-SearchBot
Allow: /

Sitemap: https://${host}/sitemap.xml
`,
    'src/proxy.ts': `import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  const accept = req.headers.get('accept') ?? '';
  if (accept.includes('text/markdown') && req.nextUrl.pathname === '/') {
    const url = req.nextUrl.clone();
    url.pathname = '/llms.txt';
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/']
};
`,
    'next.config.headers.ts': `// Merge this headers() function into your next.config.ts
export async function headers() {
  return [
    {
      source: '/llms.txt',
      headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }]
    },
    {
      source: '/(.*)',
      headers: [
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
      ]
    }
  ];
}
`,
    'src/app/privacy/page.tsx': `export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-4 text-sm opacity-80">
        ${brand} collects only the account and billing data required to deliver the service.
        Contact <a className="underline" href="mailto:${contact}">${contact}</a> for data deletion requests.
      </p>
    </main>
  );
}
`,
    'src/app/terms/page.tsx': `export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Terms of Service</h1>
      <p className="mt-4 text-sm opacity-80">
        By using ${brand} (https://${host}), you agree to use the service lawfully.
        Questions: <a className="underline" href="mailto:${contact}">${contact}</a>.
      </p>
    </main>
  );
}
`,
    'src/app/refund/page.tsx': `export default function RefundPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Refund Policy</h1>
      <p className="mt-4 text-sm opacity-80">
        Paid plans for ${brand} may be canceled anytime from the billing portal.
        For refund requests within 14 days, email <a className="underline" href="mailto:${contact}">${contact}</a>.
      </p>
    </main>
  );
}
`
  };
}

export function buildAuditFixPrompt(result: AuditResult): string {
  const failing = result.checks.filter((c) => !c.pass);
  if (failing.length === 0) {
    return `${result.final_url} already scored ${result.score}/100 (Grade ${result.grade}) on okship's launch & AI-readiness audit. No fixes required.`;
  }
  const lines = [
    `Fix the following ${failing.length} failing launch & AI-readiness checks on ${result.final_url} (current score: ${result.score}/100, Grade ${result.grade}):`,
    ''
  ];
  for (const c of failing) {
    lines.push(`- [${c.category}] ${c.title} (-${c.weight - c.earned} pts): ${c.fix} (observed: ${c.evidence})`);
  }
  lines.push(
    '',
    'After making the edits, verify locally or in production with:',
    `okship audit --url ${result.final_url} --min-score 95 --json`,
    '(Or call the free remote MCP tool `audit_url` at https://okship.vyrakit.com/mcp — no install required.)'
  );
  return lines.join('\n');
}

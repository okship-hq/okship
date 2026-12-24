import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json(
    {
      protocolVersion: '1.0',
      name: 'okship',
      description:
        'Agent-native SaaS launch control plane. Audits public URLs for security, SEO, AI discoverability, and compliance, and coordinates human approval gates for deployment workflows.',
      version: '0.1.0',
      provider: {
        organization: 'okship-hq',
        url: 'https://okship.vyrakit.com'
      },
      url: 'https://okship.vyrakit.com/mcp',
      documentationUrl: 'https://okship.vyrakit.com/docs',
      capabilities: {
        streaming: true,
        pushNotifications: false
      },
      securitySchemes: {
        none_for_readonly: {
          type: 'none',
          description: 'Remote read-only tools (audit_url, search_docs, get_spec) require no authentication.'
        },
        device_bearer: {
          type: 'http',
          scheme: 'bearer',
          description: 'Optional RFC 8628 device token for cloud approval gates and receipts.'
        }
      },
      skills: [
        {
          id: 'audit-url',
          name: 'Audit Public URL',
          description: 'Runs deterministic zero-LLM checks across security, SEO, AI discoverability, social cards, compliance, and performance.',
          inputModes: ['text', 'json'],
          outputModes: ['text', 'json']
        },
        {
          id: 'search-docs',
          name: 'Search okship Docs',
          description: 'Searches CLI commands, protocol exit codes, and error remediation guides.',
          inputModes: ['text'],
          outputModes: ['text', 'json']
        },
        {
          id: 'get-spec',
          name: 'Get Protocol Spec',
          description: 'Returns the okship v1 envelope, exit code table, and error registry.',
          inputModes: ['text'],
          outputModes: ['json']
        }
      ]
    },
    { headers: { 'cache-control': 'public, max-age=300' } }
  );
}

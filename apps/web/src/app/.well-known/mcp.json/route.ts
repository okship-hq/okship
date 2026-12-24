import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json(
    {
      name: 'io.github.okship-hq/okship',
      version: '0.1.0',
      description: 'Agent-native SaaS launch control plane.',
      registry_manifest: 'https://github.com/okship-hq/okship/blob/main/server.json',
      local: {
        transport: 'stdio',
        command: 'npx',
        args: ['-y', 'okship', 'mcp']
      },
      remote: {
        transport: 'streamable-http',
        url: 'https://okship.vyrakit.com/mcp',
        auth: 'none_required_for_readonly_tools',
        tools: ['audit_url', 'search_docs', 'get_spec']
      },
      skill_url: 'https://okship.vyrakit.com/SKILL.md',
      llms_txt: 'https://okship.vyrakit.com/llms.txt'
    },
    { headers: { 'cache-control': 'public, max-age=300' } }
  );
}

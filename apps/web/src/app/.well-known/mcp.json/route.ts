import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json(
    {
      name: 'io.github.okship-hq/okship',
      version: '0.4.1',
      description: 'Agent-native SaaS launch control plane.',
      registry_manifest: 'https://github.com/okship-hq/okship/blob/main/server.json',
      local: {
        transport: 'stdio',
        npx: 'npx -y okship-hq/cli mcp',
        homebrew: 'brew install okship-hq/tap/okship',
        npm_global: 'npm install -g okship-hq/cli',
        tarball: 'https://github.com/okship-hq/okship/releases/download/v0.4.1/okship-0.4.1.tgz',
        command: 'npx',
        args: ['-y', 'okship-hq/cli', 'mcp']
      },
      remote: {
        transport: 'streamable-http',
        url: 'https://okship.vyrakit.com/mcp',
        auth: 'none_required_for_readonly_tools',
        tools: ['audit_url', 'compare_urls', 'generate_launch_files', 'search_docs', 'get_spec']
      },
      skill_url: 'https://okship.vyrakit.com/SKILL.md',
      llms_txt: 'https://okship.vyrakit.com/llms.txt'
    },
    { headers: { 'cache-control': 'public, max-age=300' } }
  );
}

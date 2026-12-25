import { NextRequest, NextResponse } from 'next/server';
import { getErrorDef } from '@okship/protocol';
import { getDocBySlug, LLMS_TXT, PRICING_MARKDOWN } from '@/lib/content';
import { recordTelemetryEvent } from '@/lib/store';

export function GET(req: NextRequest) {
  const rawPath = req.nextUrl.searchParams.get('path') ?? '/llms.txt';
  let body: string | null = null;

  if (rawPath === '/llms.txt' || rawPath === '/index.md') {
    body = LLMS_TXT;
  } else if (rawPath === '/pricing.md') {
    body = PRICING_MARKDOWN;
  } else if (rawPath.startsWith('/docs/') && rawPath.endsWith('.md')) {
    const slug = rawPath.slice('/docs/'.length, -'.md'.length);
    body = getDocBySlug(slug)?.markdown ?? null;
  } else if (rawPath.startsWith('/errors/') && rawPath.endsWith('.md')) {
    const code = rawPath.slice('/errors/'.length, -'.md'.length);
    const def = getErrorDef(code);
    if (def) {
      body = `# ${def.code}\n\n**${def.title}**\n\n- Exit code: \`${def.exit_code}\`\n- Retryable: \`${def.retryable}\`\n- Docs: ${def.docs_url}\n\n## Fix\n${def.fix}\n`;
    }
  }

  if (!body) {
    return new NextResponse('# Not Found\n', {
      status: 404,
      headers: { 'content-type': 'text/markdown; charset=utf-8' }
    });
  }

  void recordTelemetryEvent({
    kind: 'markdown',
    path: rawPath,
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent')
  });

  return new NextResponse(body, {
    status: 200,
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=300'
    }
  });
}

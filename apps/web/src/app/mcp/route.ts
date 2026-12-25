import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createRemoteMcpServer } from '@okship/mcp';
import { checkRateLimit, recordTelemetryEvent } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handle(req: Request): Promise<Response> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const rl = await checkRateLimit(`mcp:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded. Retry in 60 seconds.' }),
      { status: 429, headers: { 'content-type': 'application/json' } }
    );
  }

  let toolName = req.method === 'GET' ? 'mcp:sse_probe' : 'mcp:rpc';
  let mcpClient = '';
  if (req.method === 'POST') {
    try {
      const peek = (await req.clone().json()) as {
        method?: string;
        params?: {
          name?: string;
          clientInfo?: { name?: string; version?: string };
        };
      };
      if (peek?.method === 'tools/call' && peek?.params?.name) {
        toolName = `tool:${peek.params.name}`;
      } else if (peek?.method) {
        toolName = `rpc:${peek.method}`;
      }
      if (peek?.params?.clientInfo?.name) {
        const cname = String(peek.params.clientInfo.name).trim().slice(0, 48);
        const cver = peek.params.clientInfo.version
          ? `/${String(peek.params.clientInfo.version).trim().slice(0, 24)}`
          : '';
        mcpClient = `${cname}${cver}`;
      }
    } catch {
      // ignore non-json bodies
    }
  }
  void recordTelemetryEvent({
    kind: 'mcp',
    path: '/mcp',
    ip,
    ua: req.headers.get('user-agent'),
    tool: toolName,
    mcpClient
  });

  const server = createRemoteMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    await transport.close();
    await server.close();
  }
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;

import { NextRequest } from 'next/server';
import { getGateById } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      const deadline = Date.now() + 60_000;
      while (Date.now() < deadline && !req.signal.aborted) {
        const gate = await getGateById(id);
        if (!gate) {
          send('error', { error: 'Gate not found' });
          break;
        }
        send('status', gate);
        if (gate.status !== 'pending') break;
        await new Promise((r) => setTimeout(r, 1000));
      }
      controller.close();
    }
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive'
    }
  });
}

import { NextRequest, NextResponse } from 'next/server';
import { LLMS_TXT } from '@/lib/content';
import { recordTelemetryEvent } from '@/lib/store';

export function GET(req: NextRequest) {
  void recordTelemetryEvent({
    kind: 'markdown',
    path: '/llms.txt',
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent')
  });
  return new NextResponse(LLMS_TXT, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' }
  });
}

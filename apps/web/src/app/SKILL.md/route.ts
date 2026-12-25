import { NextRequest, NextResponse } from 'next/server';
import { SKILL_MARKDOWN } from '@/lib/content';
import { recordTelemetryEvent } from '@/lib/store';

export function GET(req: NextRequest) {
  void recordTelemetryEvent({
    kind: 'markdown',
    path: '/SKILL.md',
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent')
  });
  return new NextResponse(SKILL_MARKDOWN, {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300' }
  });
}

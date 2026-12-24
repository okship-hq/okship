import { NextResponse } from 'next/server';
import { SKILL_MARKDOWN } from '@/lib/content';

export function GET() {
  return new NextResponse(SKILL_MARKDOWN, {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=300' }
  });
}

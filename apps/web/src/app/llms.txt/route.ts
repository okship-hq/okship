import { NextResponse } from 'next/server';
import { LLMS_TXT } from '@/lib/content';

export function GET() {
  return new NextResponse(LLMS_TXT, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' }
  });
}

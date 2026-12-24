import { NextResponse } from 'next/server';
import { PRICING_DATA } from '@/lib/content';

export function GET() {
  return NextResponse.json(PRICING_DATA, {
    headers: { 'cache-control': 'public, max-age=300' }
  });
}

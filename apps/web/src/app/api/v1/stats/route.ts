import { NextResponse } from 'next/server';
import { getTelemetrySummary } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const summary = await getTelemetrySummary();
  return NextResponse.json(summary, {
    headers: {
      'cache-control': 'public, s-maxage=15, stale-while-revalidate=30'
    }
  });
}

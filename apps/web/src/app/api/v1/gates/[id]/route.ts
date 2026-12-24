import { NextRequest, NextResponse } from 'next/server';
import { getGateById } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const gate = await getGateById(id);
  if (!gate) {
    return NextResponse.json({ error: 'Gate not found.' }, { status: 404 });
  }
  return NextResponse.json(gate);
}

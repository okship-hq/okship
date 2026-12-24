import { NextRequest, NextResponse } from 'next/server';
import { getAuditById } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const rec = await getAuditById(id);
  if (!rec) {
    return NextResponse.json({ error: 'Audit report not found.' }, { status: 404 });
  }
  return NextResponse.json(rec);
}

import { NextResponse } from 'next/server';
import { FREE_ENTITLEMENT } from '@okship/protocol';

export function GET() {
  return NextResponse.json(FREE_ENTITLEMENT);
}

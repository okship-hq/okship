import { NextRequest, NextResponse } from 'next/server';
import { pollDeviceToken } from '@/lib/store';

export async function POST(req: NextRequest) {
  let deviceCode = '';
  try {
    const body = (await req.json()) as { device_code?: string };
    deviceCode = String(body?.device_code ?? '');
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }
  if (!deviceCode) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }
  const res = await pollDeviceToken(deviceCode);
  if (res.status === 'approved') {
    return NextResponse.json({
      access_token: res.access_token,
      token_type: 'Bearer',
      device_id: res.device_id
    });
  }
  if (res.status === 'pending') {
    return NextResponse.json({ error: 'authorization_pending' }, { status: 400 });
  }
  if (res.status === 'denied') {
    return NextResponse.json({ error: 'access_denied' }, { status: 400 });
  }
  return NextResponse.json({ error: 'expired_token' }, { status: 400 });
}

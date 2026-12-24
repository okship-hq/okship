import { NextRequest, NextResponse } from 'next/server';
import { createDeviceAuth } from '@/lib/store';

export async function POST(req: NextRequest) {
  let deviceName = 'cli-device';
  try {
    const body = (await req.json()) as { device_name?: string };
    if (body?.device_name) deviceName = String(body.device_name).slice(0, 80);
  } catch {
    // optional body
  }
  const auth = createDeviceAuth(deviceName, req.nextUrl.origin);
  return NextResponse.json(auth);
}

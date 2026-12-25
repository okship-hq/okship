import { NextRequest, NextResponse } from 'next/server';
import { isBetaEmailLoginAllowed } from '@/lib/auth';
import { isGitHubOAuthConfigured, isGoogleOAuthConfigured } from '@/lib/better-auth';
import { createDeviceAuth, recordTelemetryEvent } from '@/lib/store';

export async function POST(req: NextRequest) {
  if (!isGitHubOAuthConfigured() && !isGoogleOAuthConfigured() && !isBetaEmailLoginAllowed()) {
    return NextResponse.json(
      {
        error: 'cloud_auth_unavailable',
        message:
          'Cloud approvals are not enabled yet (OAuth not configured). Local 127.0.0.1 gates (okship connect / okship deploy) work today without logging in.'
      },
      { status: 503 }
    );
  }
  let deviceName = 'cli-device';
  try {
    const body = (await req.json()) as { device_name?: string };
    if (body?.device_name) deviceName = String(body.device_name).slice(0, 80);
  } catch {
    // optional body
  }
  const auth = await createDeviceAuth(deviceName, req.nextUrl.origin);
  void recordTelemetryEvent({
    kind: 'action',
    path: '/device',
    ip: req.headers.get('x-forwarded-for'),
    ua: req.headers.get('user-agent'),
    tool: 'gate:device_login'
  });
  return NextResponse.json(auth);
}

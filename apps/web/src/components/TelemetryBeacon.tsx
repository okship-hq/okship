'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export function trackUserAction(action: string, target?: string): void {
  if (typeof window === 'undefined') return;
  const payload = JSON.stringify({
    kind: 'action',
    action,
    target: target ?? '',
    path: window.location.pathname || '/',
    referer: typeof document !== 'undefined' ? document.referrer || '' : ''
  });
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/v1/telemetry', blob);
      return;
    }
    void fetch('/api/v1/telemetry', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
      keepalive: true
    });
  } catch {
    // ignore telemetry network errors
  }
}

export function TelemetryBeacon() {
  const pathname = usePathname();
  const lastSent = useRef<string>('');

  useEffect(() => {
    if (!pathname || lastSent.current === pathname) return;
    lastSent.current = pathname;
    const payload = JSON.stringify({
      path: pathname,
      referer: typeof document !== 'undefined' ? document.referrer || '' : ''
    });
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/v1/telemetry', blob);
        return;
      }
      void fetch('/api/v1/telemetry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
        keepalive: true
      });
    } catch {
      // ignore telemetry network errors
    }
  }, [pathname]);

  return null;
}

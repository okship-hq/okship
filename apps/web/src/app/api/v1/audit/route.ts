import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildAuditFixPrompt, DnsLookupError, runAudit, SsrfBlockedError } from '@okship/core';
import { checkRateLimit, extractDomainSlug, recordTelemetryEvent, saveAudit } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  url: z.string().url()
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const ua = req.headers.get('user-agent') || '';
  const isInternalPrewarm = /okship-(prewarm|selfcheck)/i.test(ua);
  const rl = await checkRateLimit(`audit:${ip}`, isInternalPrewarm ? 120 : 20, 60 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Hourly audit limit reached (20/hour during free beta).' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Provide a valid http:// or https:// URL.' }, { status: 400 });
  }

  try {
    const result = await runAudit(parsed.data.url);
    const saved = await saveAudit(result);
    const domain = extractDomainSlug(result.final_url || result.url);
    if (!isInternalPrewarm) {
      void recordTelemetryEvent({
        kind: 'audit',
        path: `/report/${domain}`,
        ip,
        ua
      });
    }
    const origin = req.nextUrl.origin;
    return NextResponse.json({
      id: saved.id,
      domain,
      report_url: `${origin}/report/${domain}`,
      share_url: `${origin}/audit/${saved.id}`,
      fix_prompt: buildAuditFixPrompt(result),
      result
    });
  } catch (err) {
    if (err instanceof DnsLookupError) {
      return NextResponse.json(
        { error: err.message, code: 'E_AUDIT_FETCH_FAILED' },
        { status: 502 }
      );
    }
    if (err instanceof SsrfBlockedError) {
      return NextResponse.json(
        { error: err.message, code: 'E_AUDIT_SSRF_BLOCKED' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: (err as Error).message, code: 'E_AUDIT_FETCH_FAILED' },
      { status: 502 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DnsLookupError, runVisibilityRadar, SsrfBlockedError } from '@okship/core';
import {
  checkAndConsumePaidRadarBudget,
  checkRateLimit,
  extractDomainSlug,
  getCachedVisibilityReport,
  getLatestAuditByDomain,
  isPaidCreditsCooldownActive,
  markPaidCreditsEmpty,
  recordTelemetryEvent,
  saveAudit,
  saveVisibilityReport
} from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const BodySchema = z.object({
  url: z.string().min(3).max(300),
  query: z.string().max(140).optional(),
  force: z.boolean().optional()
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const ua = req.headers.get('user-agent') || '';
  const isInternalPrewarm = /okship-(prewarm|selfcheck)/i.test(ua);

  const rl = await checkRateLimit(`visibility:${ip}`, isInternalPrewarm ? 120 : 12, 60 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Hourly AI Visibility Radar limit reached (12/hour during free beta).' },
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
    return NextResponse.json({ error: 'Provide a valid website URL.' }, { status: 400 });
  }

  const rawUrl = parsed.data.url.trim();
  const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const customQuery = parsed.data.query?.trim() || undefined;
  const domain = extractDomainSlug(normalizedUrl);

  if (!domain || !domain.includes('.')) {
    return NextResponse.json({ error: 'Enter a valid public domain (e.g. yoursite.com).' }, { status: 400 });
  }

  const origin = req.nextUrl.origin;

  // Serve 24h cached visibility report immediately unless force=true
  if (!parsed.data.force) {
    const cached = await getCachedVisibilityReport(domain, customQuery ?? '');
    if (cached) {
      if (!isInternalPrewarm) {
        void recordTelemetryEvent({
          kind: 'audit',
          path: `/report/${domain}`,
          ip,
          ua,
          tool: 'radar:visibility_cached',
          targetHint: domain
        });
      }
      return NextResponse.json({
        cached: true,
        domain,
        report_url: `${origin}/report/${domain}`,
        result: cached
      });
    }
  }

  try {
    // Reuse fresh technical audit (< 24h) if already cached for this domain
    const prevAudit = !parsed.data.force ? await getLatestAuditByDomain(domain) : null;
    const isAuditFresh =
      prevAudit && Date.now() - Date.parse(prevAudit.created_at) < 24 * 60 * 60 * 1000;

    // Hard cost protection: only allow paid OpenRouter web-search if key exists, not in 402 cooldown, and within daily cap
    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim() || '';
    const dailyCap = Number(process.env.OKSHIP_RADAR_DAILY_PAID_LIMIT || '60');
    let allowPaidWebSearch = false;
    if (openRouterKey && dailyCap > 0) {
      const inCooldown = await isPaidCreditsCooldownActive();
      if (!inCooldown) {
        allowPaidWebSearch = await checkAndConsumePaidRadarBudget(dailyCap);
      }
    }

    const result = await runVisibilityRadar({
      url: normalizedUrl,
      query: customQuery,
      openRouterApiKey: openRouterKey || undefined,
      githubToken: process.env.GITHUB_TOKEN?.trim() || undefined,
      allowPaidWebSearch,
      existingAudit: isAuditFresh ? prevAudit.result : undefined
    });

    if (result.paid_credits_exhausted) {
      await markPaidCreditsEmpty();
    }

    await Promise.all([
      saveVisibilityReport(result, customQuery ?? ''),
      saveAudit(result.technical_audit)
    ]);

    if (!isInternalPrewarm) {
      void recordTelemetryEvent({
        kind: 'audit',
        path: `/report/${result.domain}`,
        ip,
        ua,
        tool: 'radar:visibility_live',
        targetHint: result.domain
      });
    }

    return NextResponse.json({
      cached: false,
      domain: result.domain,
      report_url: `${origin}/report/${result.domain}`,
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

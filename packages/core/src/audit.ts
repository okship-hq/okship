import type { AuditCategory, AuditCheck, AuditResult } from '@okship/protocol';
import { DnsLookupError, assertPublicUrl, isValidHttpUrl } from './validation.js';

export interface AuditOptions {
  timeoutMs?: number;
  allowPrivateNetwork?: boolean;
  fetchImpl?: typeof fetch;
}

const AI_BOTS = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'OAI-SearchBot'];

function gradeFromScore(score: number): AuditResult['grade'] {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 65) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

function extractMeta(html: string, attr: 'name' | 'property', key: string): string | null {
  const re1 = new RegExp(
    `<meta[^>]*${attr}=["']${key}["'][^>]*content=["']([^"']*)["'][^>]*>`,
    'i'
  );
  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${key}["'][^>]*>`,
    'i'
  );
  return re1.exec(html)?.[1]?.trim() || re2.exec(html)?.[1]?.trim() || null;
}

function extractTag(html: string, tag: string): string | null {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const raw = re.exec(html)?.[1];
  if (!raw) return null;
  return raw.replace(/<[^>]+>/g, '').trim() || null;
}

function parseBlockedAiBots(robotsTxt: string): string[] {
  const lines = robotsTxt.split(/\r?\n/);
  const blocks: { agents: string[]; rules: { type: 'allow' | 'disallow'; path: string }[] }[] = [];
  let current: { agents: string[]; rules: { type: 'allow' | 'disallow'; path: string }[] } | null = null;
  for (const rawLine of lines) {
    const line = rawLine.split('#')[0]?.trim() ?? '';
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (field === 'user-agent') {
      if (!current || current.rules.length > 0) {
        current = { agents: [], rules: [] };
        blocks.push(current);
      }
      current.agents.push(val.toLowerCase());
    } else if (current && (field === 'disallow' || field === 'allow')) {
      current.rules.push({ type: field, path: val });
    }
  }
  const blocked: string[] = [];
  for (const bot of AI_BOTS) {
    const botLower = bot.toLowerCase();
    const specific = blocks.filter((b) => b.agents.includes(botLower));
    const applicable = specific.length > 0 ? specific : blocks.filter((b) => b.agents.includes('*'));
    const disallowsRoot = applicable.some((b) =>
      b.rules.some((r) => r.type === 'disallow' && r.path === '/')
    );
    const allowsRoot = applicable.some((b) =>
      b.rules.some((r) => r.type === 'allow' && r.path === '/')
    );
    if (disallowsRoot && !allowsRoot) blocked.push(bot);
  }
  return blocked;
}

async function safeFetch(
  url: string,
  opts: {
    timeoutMs: number;
    fetchImpl: typeof fetch;
    headers?: Record<string, string>;
    redirect?: 'follow' | 'error' | 'manual';
    method?: string;
    allowPrivateNetwork: boolean;
  }
): Promise<{ res: Response; ttfbMs: number } | null> {
  if (!opts.allowPrivateNetwork) {
    await assertPublicUrl(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  const start = Date.now();
  try {
    const res = await opts.fetchImpl(url, {
      method: opts.method ?? 'GET',
      redirect: opts.redirect ?? 'follow',
      headers: {
        'user-agent': 'okship-audit/0.1 (+https://okship.vyrakit.com)',
        ...opts.headers
      },
      signal: controller.signal
    });
    const ttfbMs = Date.now() - start;
    if (!opts.allowPrivateNetwork && res.url && res.url !== url) {
      await assertPublicUrl(res.url);
    }
    return { res, ttfbMs };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SsrfBlockedError';
  }
}

export async function runAudit(rawUrl: string, opts?: AuditOptions): Promise<AuditResult> {
  const startedAt = Date.now();
  const timeoutMs = opts?.timeoutMs ?? 10000;
  const allowPrivateNetwork = Boolean(opts?.allowPrivateNetwork);
  const fetchImpl = opts?.fetchImpl ?? fetch;

  if (!isValidHttpUrl(rawUrl)) {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (!allowPrivateNetwork) {
    try {
      await assertPublicUrl(rawUrl);
    } catch (err) {
      if (err instanceof DnsLookupError) {
        throw err;
      }
      throw new SsrfBlockedError((err as Error).message);
    }
  }

  const baseUrl = new URL(rawUrl);
  const origin = baseUrl.origin;

  const mainFetch = await safeFetch(rawUrl, {
    timeoutMs,
    fetchImpl,
    allowPrivateNetwork
  });
  if (!mainFetch) {
    const hasProxyEnv = Boolean(process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy);
    const nodeMajor = Number(process.versions.node.split('.')[0] ?? 0);
    const proxyHint =
      hasProxyEnv && nodeMajor < 22
        ? ' (Note: Node <22 native fetch ignores HTTPS_PROXY; use Node 22+ with NODE_USE_ENV_PROXY=1 or check direct network connectivity.)'
        : '';
    throw new Error(`Failed to fetch ${rawUrl}${proxyHint}`);
  }

  const { res: mainRes, ttfbMs } = mainFetch;
  const finalUrl = mainRes.url || rawUrl;
  const finalOrigin = new URL(finalUrl).origin;
  const html = await mainRes.text();
  const htmlBytes = Buffer.byteLength(html, 'utf8');

  // Parallel auxiliary checks
  const [robotsFetch, sitemapFetch, llmsFetch, mdFetch, privacyFetch, privacyAltFetch, termsFetch, tosFetch, refundFetch, refundAltFetch] =
    await Promise.all([
      safeFetch(`${finalOrigin}/robots.txt`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/sitemap.xml`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/llms.txt`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(finalUrl, {
        timeoutMs,
        fetchImpl,
        allowPrivateNetwork,
        headers: { accept: 'text/markdown' }
      }),
      safeFetch(`${finalOrigin}/privacy`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/privacy-policy`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/terms`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/tos`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/refund`, { timeoutMs, fetchImpl, allowPrivateNetwork }),
      safeFetch(`${finalOrigin}/refund-policy`, { timeoutMs, fetchImpl, allowPrivateNetwork })
    ]);

  const robotsTxt = robotsFetch && robotsFetch.res.ok ? await robotsFetch.res.text() : '';
  const sitemapText = sitemapFetch && sitemapFetch.res.ok ? await sitemapFetch.res.text() : '';
  const llmsTxt = llmsFetch && llmsFetch.res.ok ? await llmsFetch.res.text() : '';

  const checks: AuditCheck[] = [];
  const add = (
    id: string,
    category: AuditCategory,
    title: string,
    weight: number,
    pass: boolean,
    evidence: string,
    fix: string,
    autofix_available = false,
    partial?: number
  ) => {
    const earned = pass ? weight : Math.max(0, Math.min(weight, partial ?? 0));
    checks.push({ id, category, title, weight, earned, pass, evidence, fix, autofix_available });
  };

  // --- Security & Reachability (20) ---
  const isHttps = finalUrl.startsWith('https://');
  add(
    'sec.https',
    'security',
    'HTTPS enabled',
    8,
    isHttps,
    isHttps ? `Final URL uses HTTPS (${finalUrl})` : `Final URL is not HTTPS (${finalUrl})`,
    'Serve the site over HTTPS and redirect HTTP requests to HTTPS.'
  );
  add(
    'sec.status',
    'security',
    'HTTP 200 reachable',
    4,
    mainRes.status >= 200 && mainRes.status < 300,
    `HTTP ${mainRes.status}`,
    'Ensure the landing route returns HTTP 200 without errors.'
  );
  const hsts = mainRes.headers.get('strict-transport-security');
  add(
    'sec.hsts',
    'security',
    'HSTS header present',
    4,
    Boolean(hsts),
    hsts ? `strict-transport-security: ${hsts}` : 'Missing strict-transport-security header',
    'Add Strict-Transport-Security: max-age=31536000; includeSubDomains.'
  );
  const xcto = mainRes.headers.get('x-content-type-options');
  const csp = mainRes.headers.get('content-security-policy');
  const xfo = mainRes.headers.get('x-frame-options');
  const secHeaderCount = [xcto, csp, xfo].filter(Boolean).length;
  add(
    'sec.headers',
    'security',
    'Security headers configured',
    4,
    secHeaderCount >= 2,
    `Found ${secHeaderCount}/3 (x-content-type-options, content-security-policy, x-frame-options)`,
    'Configure X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and a Content-Security-Policy header.',
    false,
    secHeaderCount === 1 ? 2 : 0
  );

  // --- SEO Basics (20) ---
  const title = extractTag(html, 'title');
  add(
    'seo.title',
    'seo',
    'Title tag present',
    4,
    Boolean(title && title.length >= 10),
    title ? `Title (${title.length} chars): ${title.slice(0, 80)}` : 'Missing <title>',
    'Add a descriptive <title> between 10 and 65 characters.'
  );
  const desc = extractMeta(html, 'name', 'description');
  add(
    'seo.description',
    'seo',
    'Meta description present',
    4,
    Boolean(desc && desc.length >= 40),
    desc ? `Description (${desc.length} chars)` : 'Missing meta description',
    'Add a concise <meta name="description" content="..."> summarizing the product value.'
  );
  const hasCanonical = /<link[^>]*rel=["']canonical["'][^>]*>/i.test(html);
  add(
    'seo.canonical',
    'seo',
    'Canonical URL set',
    3,
    hasCanonical,
    hasCanonical ? 'rel="canonical" found' : 'Missing canonical link tag',
    'Add <link rel="canonical" href="https://yourdomain.com/"> in <head>.'
  );
  const h1 = extractTag(html, 'h1');
  add(
    'seo.h1',
    'seo',
    'Primary H1 heading present',
    3,
    Boolean(h1),
    h1 ? `H1: ${h1.slice(0, 80)}` : 'Missing <h1>',
    'Include one clear <h1> describing the product on the homepage.'
  );
  add(
    'seo.robots',
    'seo',
    'robots.txt reachable',
    3,
    Boolean(robotsFetch?.res.ok && robotsTxt.length > 0),
    robotsFetch?.res.ok ? `HTTP ${robotsFetch.res.status} (${robotsTxt.length} bytes)` : 'robots.txt missing or unreachable',
    'Serve /robots.txt allowing crawlers and referencing your sitemap.',
    true
  );
  const validSitemap = Boolean(sitemapFetch?.res.ok && /<urlset|<sitemapindex/i.test(sitemapText));
  add(
    'seo.sitemap',
    'seo',
    'sitemap.xml reachable',
    3,
    validSitemap,
    validSitemap ? `Valid XML sitemap (${sitemapText.length} bytes)` : 'sitemap.xml missing or invalid XML',
    'Serve a valid /sitemap.xml listing all public routes.',
    true
  );

  // --- AI Discoverability (25) ---
  const hasLlms = Boolean(llmsFetch?.res.ok && llmsTxt.trim().startsWith('#'));
  add(
    'ai.llms_txt',
    'ai_discovery',
    'llms.txt published',
    8,
    hasLlms,
    hasLlms ? `llms.txt found (${llmsTxt.length} bytes)` : 'Missing or malformed /llms.txt',
    'Publish /llms.txt starting with "# Brand" followed by a blockquote summary and H2 link sections.',
    true
  );
  const blockedBots = robotsTxt ? parseBlockedAiBots(robotsTxt) : [];
  add(
    'ai.crawlers',
    'ai_discovery',
    'AI search crawlers allowed',
    7,
    Boolean(robotsFetch?.res.ok && blockedBots.length === 0),
    !robotsFetch?.res.ok
      ? 'robots.txt unavailable'
      : blockedBots.length === 0
        ? `All ${AI_BOTS.length} AI crawlers allowed`
        : `Blocked: ${blockedBots.join(', ')}`,
    'Allow GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and OAI-SearchBot in /robots.txt.',
    true
  );
  const hasJsonLd = /<script[^>]*type=["']application\/ld\+json["'][^>]*>/i.test(html);
  add(
    'ai.json_ld',
    'ai_discovery',
    'Structured JSON-LD present',
    5,
    hasJsonLd,
    hasJsonLd ? 'application/ld+json script tag found' : 'No JSON-LD structured data found',
    'Embed Organization / SoftwareApplication JSON-LD in the homepage <head>.',
    true
  );
  const mdContentType = mdFetch?.res.headers.get('content-type') ?? '';
  const hasMdNegotiation = Boolean(mdFetch?.res.ok && mdContentType.toLowerCase().includes('text/markdown'));
  add(
    'ai.markdown_negotiation',
    'ai_discovery',
    'Markdown content negotiation',
    5,
    hasMdNegotiation,
    hasMdNegotiation
      ? `Accept: text/markdown returned ${mdContentType}`
      : `Accept: text/markdown returned ${mdContentType || 'no response'}`,
    'Serve clean Markdown when requests send Accept: text/markdown, and link alternate .md docs.'
  );

  // --- Social Cards (10) ---
  const ogTitle = extractMeta(html, 'property', 'og:title');
  const ogDesc = extractMeta(html, 'property', 'og:description');
  const ogImage = extractMeta(html, 'property', 'og:image');
  const twCard = extractMeta(html, 'name', 'twitter:card');
  add(
    'social.og_tags',
    'social',
    'Open Graph meta tags complete',
    5,
    Boolean(ogTitle && ogDesc && ogImage),
    `og:title=${Boolean(ogTitle)}, og:description=${Boolean(ogDesc)}, og:image=${Boolean(ogImage)}`,
    'Add og:title, og:description, and og:image (1200x630) meta tags.',
    false,
    ogTitle || ogImage ? 2 : 0
  );
  add(
    'social.twitter_card',
    'social',
    'Twitter card configured',
    5,
    Boolean(twCard),
    twCard ? `twitter:card=${twCard}` : 'Missing twitter:card meta tag',
    'Add <meta name="twitter:card" content="summary_large_image">.'
  );

  // --- Compliance Ready (15) ---
  const hasPrivacyLink = /href=["'][^"']*privacy[^"']*["']/i.test(html);
  const hasTermsLink = /href=["'][^"']*terms[^"']*["']/i.test(html);
  const hasRefundLink = /href=["'][^"']*refund[^"']*["']/i.test(html);
  const privacyOk = Boolean(privacyFetch?.res.ok) || hasPrivacyLink;
  const termsOk = Boolean(termsFetch?.res.ok) || hasTermsLink;
  const refundOk = Boolean(refundFetch?.res.ok) || hasRefundLink;
  const hasContact =
    /mailto:/i.test(html) ||
    /href=["'][^"']*contact[^"']*["']/i.test(html) ||
    /support@|hello@|team@/i.test(html);

  const privacyPage = privacyFetch?.res.ok
    ? '/privacy'
    : privacyAltFetch?.res.ok
      ? '/privacy-policy'
      : null;
  const termsPage = termsFetch?.res.ok
    ? '/terms'
    : tosFetch?.res.ok
      ? '/tos'
      : null;
  const refundPage = refundFetch?.res.ok
    ? '/refund'
    : refundAltFetch?.res.ok
      ? '/refund-policy'
      : null;

  add(
    'comp.privacy',
    'compliance',
    'Privacy policy accessible',
    4,
    Boolean(privacyPage),
    privacyPage ? `${privacyPage} returned HTTP 200` : privacyOk ? 'Link found but privacy page returned non-200' : 'Missing /privacy or /privacy-policy page',
    'Publish an accessible /privacy (or /privacy-policy) page before applying for Paddle/Stripe approval.',
    true
  );
  add(
    'comp.terms',
    'compliance',
    'Terms of service accessible',
    4,
    Boolean(termsPage),
    termsPage ? `${termsPage} returned HTTP 200` : termsOk ? 'Link found but terms page returned non-200' : 'Missing /terms or /tos page',
    'Publish an accessible /terms (or /tos) page covering acceptable use and liability.',
    true
  );
  add(
    'comp.refund',
    'compliance',
    'Refund policy accessible',
    4,
    Boolean(refundPage),
    refundPage ? `${refundPage} returned HTTP 200` : refundOk ? 'Link found but refund page returned non-200' : 'Missing /refund or /refund-policy page',
    'Publish an accessible /refund (or /refund-policy) policy (required by Paddle/MoR reviewers).',
    true
  );
  add(
    'comp.contact',
    'compliance',
    'Contact email or page visible',
    3,
    hasContact,
    hasContact ? 'Contact signal detected in HTML' : 'No mailto:, contact link, or support email detected',
    'Add a visible support email or /contact link in your footer.'
  );

  // --- Performance (10) ---
  add(
    'perf.ttfb',
    'performance',
    'Fast initial TTFB',
    5,
    ttfbMs <= 800,
    `TTFB: ${ttfbMs} ms`,
    'Cache static pages at the CDN edge to keep TTFB under 800ms.',
    false,
    ttfbMs <= 1500 ? 3 : 0
  );
  add(
    'perf.html_size',
    'performance',
    'Lean HTML payload',
    3,
    htmlBytes <= 150_000,
    `HTML size: ${(htmlBytes / 1024).toFixed(1)} KB`,
    'Keep initial HTML under 150 KB by deferring large inline payloads.',
    false,
    htmlBytes <= 300_000 ? 1 : 0
  );
  const headMatch = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '';
  const blockingScripts = (
    headMatch.match(
      /<script(?![^>]*(?:\bdefer\b|\basync\b|\bnomodule\b|type=["'](?:application\/ld\+json|module)["']))[^>]*\bsrc=/gi
    ) ?? []
  ).length;
  add(
    'perf.blocking_scripts',
    'performance',
    'No render-blocking head scripts',
    2,
    blockingScripts === 0,
    `${blockingScripts} blocking <script src> tag(s) in <head>`,
    'Add defer/async or move scripts to the bottom of the document.'
  );

  const categories: AuditCategory[] = [
    'security',
    'seo',
    'ai_discovery',
    'social',
    'compliance',
    'performance'
  ];
  const categoryScores = {} as AuditResult['category_scores'];
  let totalEarned = 0;
  let totalPossible = 0;
  for (const cat of categories) {
    const catChecks = checks.filter((c) => c.category === cat);
    const earned = catChecks.reduce((s, c) => s + c.earned, 0);
    const possible = catChecks.reduce((s, c) => s + c.weight, 0);
    categoryScores[cat] = { earned, possible };
    totalEarned += earned;
    totalPossible += possible;
  }
  const score = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;
  const failed = checks.filter((c) => !c.pass);
  const summary =
    failed.length === 0
      ? `All ${checks.length} checks passed (${score}/100, Grade ${gradeFromScore(score)}).`
      : `${checks.length - failed.length}/${checks.length} checks passed (${score}/100, Grade ${gradeFromScore(score)}). Top fix: ${failed[0]?.title}.`;

  void origin;
  return {
    url: rawUrl,
    final_url: finalUrl,
    checked_at: new Date().toISOString(),
    score,
    grade: gradeFromScore(score),
    category_scores: categoryScores,
    checks,
    summary,
    duration_ms: Math.max(0, Date.now() - startedAt)
  };
}

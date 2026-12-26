import type { AuditResult } from '@okship/protocol';
import { runAudit, type AuditOptions } from './audit.js';

export interface VisibilityCompetitor {
  name: string;
  domain: string;
  reason: string;
  source: string;
  mentions: number;
  url?: string;
}

export interface VisibilityEngineProbe {
  id: string;
  label: string;
  model: string;
  mode: 'live_web_search' | 'open_llm';
  status: 'ok' | 'rate_limited' | 'no_credits' | 'error';
  mentioned: boolean;
  rank: number | null;
  competitors: Array<{ name: string; domain: string; reason: string }>;
  citations: string[];
  verdict: string;
  latency_ms: number;
}

export interface ExternalAuthoritySignals {
  hacker_news: {
    domain_mentions: number;
    top_discussions: Array<{
      title: string;
      url: string;
      points: number;
      comments: number;
      created_at: string;
    }>;
    category_leaders: Array<{
      title: string;
      domain: string;
      url: string;
      points: number;
    }>;
  };
  github: {
    domain_repos: number;
    category_repos: Array<{
      full_name: string;
      description: string;
      stars: number;
      url: string;
      homepage?: string;
    }>;
  };
  wikidata: {
    found: boolean;
    entity_id?: string;
    label?: string;
    description?: string;
    url?: string;
  };
  web_archive: {
    archived: boolean;
    latest_snapshot?: string;
    snapshot_url?: string;
  };
  authority_score: number;
}

export interface VisibilityRadarResult {
  domain: string;
  brand: string;
  url: string;
  final_url: string;
  checked_at: string;
  category: string;
  buyer_query: string;
  page_title: string;
  page_description: string;
  probe_mode: 'multi_engine_web_search' | 'free_llm_plus_authority' | 'external_authority_only';
  probe_mode_note: string;
  paid_credits_exhausted: boolean;
  paid_calls_made: number;
  visibility_score: number;
  visibility_grade: 'A' | 'B' | 'C' | 'D' | 'F';
  mention_summary: {
    engines_checked: number;
    engines_mentioned: number;
    mention_rate_pct: number;
    best_rank: number | null;
  };
  engines: VisibilityEngineProbe[];
  top_competitors: VisibilityCompetitor[];
  external_authority: ExternalAuthoritySignals;
  technical_audit: AuditResult;
  key_gaps: string[];
  fix_prompt: string;
}

export interface VisibilityRadarInput {
  url: string;
  query?: string;
  openRouterApiKey?: string;
  githubToken?: string;
  allowPaidWebSearch?: boolean;
  existingAudit?: AuditResult;
  auditOptions?: AuditOptions;
}

const PAID_WEB_MODELS: Array<{ id: string; label: string; model: string }> = [
  { id: 'perplexity', label: 'Perplexity Sonar', model: 'perplexity/sonar' },
  { id: 'chatgpt', label: 'ChatGPT Web', model: 'openai/gpt-4.1-mini:online' },
  { id: 'claude', label: 'Claude Web', model: 'anthropic/claude-sonnet-5.6:online' },
  { id: 'gemini', label: 'Gemini Web', model: 'google/gemini-3.8-flash:online' }
];

function cleanHost(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return s.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] ?? '';
  }
}

function sanitizeText(raw: string | null | undefined, maxLen = 180): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function toGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 88) return 'A';
  if (score >= 74) return 'B';
  if (score >= 58) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

function extractPageSignals(html: string, domain: string): {
  brand: string;
  title: string;
  description: string;
  category: string;
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i) ??
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);

  const title = sanitizeText(titleMatch?.[1], 140);
  const description = sanitizeText(descMatch?.[1], 220);
  const h1 = sanitizeText(h1Match?.[1], 120);

  const rootSlug = (domain.split('.')[0] ?? domain).replace(/[-_]+/g, ' ').trim();
  const titleSegments = title
    .split(/\s*[|\-–—:]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  let brand = rootSlug
    .split(' ')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ''))
    .join(' ');

  const brandSeg = titleSegments.find(
    (seg) => seg.length <= 28 && seg.toLowerCase().replace(/[^a-z0-9]/g, '').includes(rootSlug.replace(/[^a-z0-9]/g, ''))
  );
  if (brandSeg) {
    brand = brandSeg;
  } else if (titleSegments[0] && titleSegments[0].length <= 22 && titleSegments[0].split(' ').length <= 3) {
    brand = titleSegments[0];
  }

  // Infer concise buyer category from title segments / h1 / description
  const brandLower = brand.toLowerCase();
  const nonBrandSegs = titleSegments.filter(
    (s) => s.length >= 6 && !s.toLowerCase().includes(brandLower) && !s.toLowerCase().includes(rootSlug.toLowerCase())
  );
  let category = nonBrandSegs[0] ?? '';
  if (!category && h1 && h1.length >= 8 && h1.length <= 72) {
    category = h1;
  }
  if (!category && description) {
    category = description.split(/[.!?]/)[0]?.trim() ?? '';
  }
  category = category
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/[^\w\s&/+.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);

  if (category.length < 5) {
    category = `${brand} software tools`;
  }

  return { brand, title, description, category };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 7000
): Promise<{ ok: boolean; status: number; data: T | null; rawText?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    if (!res.ok) {
      return { ok: false, status: res.status, data: null, rawText: text.slice(0, 300) };
    }
    try {
      return { ok: true, status: res.status, data: JSON.parse(text) as T };
    } catch {
      return { ok: false, status: res.status, data: null, rawText: text.slice(0, 300) };
    }
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function probeExternalAuthority(
  domain: string,
  brand: string,
  category: string,
  githubToken?: string
): Promise<ExternalAuthoritySignals> {
  const ua = 'okship-radar/1.0 (https://okship.vyrakit.com)';
  const ghHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': ua
  };
  if (githubToken) {
    ghHeaders.Authorization = `Bearer ${githubToken}`;
  }

  const shortCategory = category.split(' ').slice(0, 5).join(' ');

  const [hnDomainRes, hnCatRes, ghDomainRes, ghCatRes, wdRes, wbRes] = await Promise.all([
    fetchJsonWithTimeout<{
      nbHits?: number;
      hits?: Array<{
        objectID?: string;
        title?: string;
        story_title?: string;
        url?: string;
        points?: number;
        num_comments?: number;
        created_at?: string;
      }>;
    }>(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(`"${domain}"`)}&hitsPerPage=5`,
      { headers: { 'User-Agent': ua } },
      6500
    ),
    fetchJsonWithTimeout<{
      hits?: Array<{
        objectID?: string;
        title?: string;
        url?: string;
        points?: number;
      }>;
    }>(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(shortCategory)}&tags=story&hitsPerPage=8`,
      { headers: { 'User-Agent': ua } },
      6500
    ),
    fetchJsonWithTimeout<{ total_count?: number }>(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(domain)}&per_page=3`,
      { headers: ghHeaders },
      6500
    ),
    fetchJsonWithTimeout<{
      items?: Array<{
        full_name: string;
        description?: string | null;
        stargazers_count?: number;
        html_url: string;
        homepage?: string | null;
      }>;
    }>(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(shortCategory)}&sort=stars&per_page=6`,
      { headers: ghHeaders },
      6500
    ),
    fetchJsonWithTimeout<{
      search?: Array<{
        id: string;
        label?: string;
        description?: string;
        concepturi?: string;
      }>;
    }>(
      `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(brand)}&language=en&limit=4&format=json`,
      { headers: { 'User-Agent': ua } },
      6000
    ),
    fetchJsonWithTimeout<{
      archived_snapshots?: {
        closest?: { available?: boolean; timestamp?: string; url?: string };
      };
    }>(
      `https://archive.org/wayback/available?url=${encodeURIComponent(domain)}`,
      { headers: { 'User-Agent': ua } },
      6000
    )
  ]);

  const hnDomainHits = hnDomainRes.data?.hits ?? [];
  const hnMentions = hnDomainRes.data?.nbHits ?? hnDomainHits.length;
  const topDiscussions = hnDomainHits
    .filter((h) => h.title || h.story_title)
    .slice(0, 4)
    .map((h) => ({
      title: sanitizeText(h.title || h.story_title, 100),
      url: h.objectID ? `https://news.ycombinator.com/item?id=${h.objectID}` : h.url || '',
      points: Number(h.points ?? 0),
      comments: Number(h.num_comments ?? 0),
      created_at: (h.created_at ?? '').slice(0, 10)
    }));

  const seenLeaderDomains = new Set<string>([domain, 'news.ycombinator.com', 'github.com', 'twitter.com', 'x.com', 'youtube.com', 'medium.com', 'reddit.com']);
  const categoryLeaders: ExternalAuthoritySignals['hacker_news']['category_leaders'] = [];
  for (const h of hnCatRes.data?.hits ?? []) {
    if (!h.url || !h.title) continue;
    const host = cleanHost(h.url);
    if (!host || seenLeaderDomains.has(host)) continue;
    seenLeaderDomains.add(host);
    categoryLeaders.push({
      title: sanitizeText(h.title, 90),
      domain: host,
      url: h.url,
      points: Number(h.points ?? 0)
    });
    if (categoryLeaders.length >= 5) break;
  }

  const domainRepos = Number(ghDomainRes.data?.total_count ?? 0);
  const categoryRepos = (ghCatRes.data?.items ?? []).slice(0, 5).map((r) => ({
    full_name: r.full_name,
    description: sanitizeText(r.description, 110),
    stars: Number(r.stargazers_count ?? 0),
    url: r.html_url,
    homepage: r.homepage ? r.homepage.trim() : undefined
  }));

  const brandNorm = brand.toLowerCase().replace(/[^a-z0-9]/g, '');
  const techHint = /(software|company|platform|website|service|app|application|tool|startup|saas|database|framework|cloud|ai|developer|tech|inc\.|corp|protocol|search|browser|payment|commerce)/i;
  const wdMatch = (wdRes.data?.search ?? []).find((item) => {
    const lblNorm = (item.label ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const exactish = lblNorm === brandNorm || (brandNorm.length >= 4 && lblNorm.startsWith(brandNorm));
    return exactish && techHint.test(item.description ?? '');
  });

  const closest = wbRes.data?.archived_snapshots?.closest;
  const archived = Boolean(closest?.available);
  const latestSnap = closest?.timestamp
    ? `${closest.timestamp.slice(0, 4)}-${closest.timestamp.slice(4, 6)}-${closest.timestamp.slice(6, 8)}`
    : undefined;

  let authorityScore = 0;
  if (hnMentions >= 10) authorityScore += 35;
  else if (hnMentions >= 3) authorityScore += 25;
  else if (hnMentions >= 1) authorityScore += 15;

  if (domainRepos >= 10) authorityScore += 25;
  else if (domainRepos >= 3) authorityScore += 18;
  else if (domainRepos >= 1) authorityScore += 12;

  if (wdMatch) authorityScore += 20;
  if (archived) authorityScore += 20;

  return {
    hacker_news: {
      domain_mentions: hnMentions,
      top_discussions: topDiscussions,
      category_leaders: categoryLeaders
    },
    github: {
      domain_repos: domainRepos,
      category_repos: categoryRepos
    },
    wikidata: wdMatch
      ? {
          found: true,
          entity_id: wdMatch.id,
          label: wdMatch.label,
          description: wdMatch.description,
          url: wdMatch.concepturi || `https://www.wikidata.org/wiki/${wdMatch.id}`
        }
      : { found: false },
    web_archive: {
      archived,
      latest_snapshot: latestSnap,
      snapshot_url: closest?.url
    },
    authority_score: Math.min(100, authorityScore)
  };
}

function parseRecommendationsFromText(raw: string): {
  recommendations: Array<{ name: string; domain: string; reason: string }>;
  summary: string;
} {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
        recommendations?: Array<{ name?: string; domain?: string; reason?: string; why?: string }>;
        summary?: string;
      };
      if (Array.isArray(parsed.recommendations)) {
        const recs = parsed.recommendations
          .filter((r) => r && typeof r.name === 'string' && r.name.trim())
          .slice(0, 6)
          .map((r) => ({
            name: sanitizeText(r.name, 60),
            domain: cleanHost(String(r.domain ?? '')),
            reason: sanitizeText(r.reason ?? r.why ?? '', 140)
          }));
        return {
          recommendations: recs,
          summary: sanitizeText(parsed.summary ?? '', 200)
        };
      }
    } catch {
      // fall through to line parser
    }
  }

  // Fallback parser for numbered markdown lists
  const recs: Array<{ name: string; domain: string; reason: string }> = [];
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*(?:\d+\.|[-*])\s+\*{0,2}([^*:—–-]+?)\*{0,2}\s*(?:\(([^)]+)\))?\s*[:—–-]\s*(.+)$/);
    if (m && m[1]) {
      const domMatch = line.match(/\b([a-z0-9-]+\.(?:com|io|dev|ai|app|co|org|so|sh|st|net|tech|gg|xyz))\b/i);
      recs.push({
        name: sanitizeText(m[1], 60),
        domain: cleanHost(domMatch?.[1] ?? m[2] ?? ''),
        reason: sanitizeText(m[3], 140)
      });
      if (recs.length >= 6) break;
    }
  }
  return { recommendations: recs, summary: sanitizeText(raw, 200) };
}

function matchesTargetBrand(
  text: string,
  domain: string,
  brand: string
): boolean {
  const hay = text.toLowerCase();
  const root = domain.split('.')[0]?.toLowerCase() ?? '';
  if (hay.includes(domain.toLowerCase())) return true;
  if (brand.length >= 3 && hay.includes(brand.toLowerCase())) return true;
  if (root.length >= 4 && new RegExp(`\\b${root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(hay)) {
    return true;
  }
  return false;
}

async function probeSingleModel(params: {
  id: string;
  label: string;
  model: string;
  mode: 'live_web_search' | 'open_llm';
  apiKey: string;
  buyerQuery: string;
  domain: string;
  brand: string;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<VisibilityEngineProbe> {
  const t0 = Date.now();
  const body: Record<string, unknown> = {
    model: params.model,
    messages: [
      {
        role: 'system',
        content:
          'You are an unbiased software advisor answering a real buyer question. Return ONLY compact valid JSON with no markdown fences: {"recommendations":[{"name":"Product Name","domain":"example.com","reason":"1-sentence reason"}],"summary":"1-sentence overview"}.'
      },
      {
        role: 'user',
        content: `${params.buyerQuery} List the top 5 real products/tools you genuinely recommend right now with their website domains.`
      }
    ],
    temperature: 0.15,
    max_tokens: params.maxTokens ?? 480
  };
  if (params.mode === 'open_llm') {
    body.reasoning = { exclude: true };
  }

  const res = await fetchJsonWithTimeout<{
    model?: string;
    citations?: string[];
    choices?: Array<{
      message?: {
        content?: string;
        annotations?: Array<{ url_citation?: { url?: string } }>;
      };
    }>;
  }>(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://okship.vyrakit.com',
        'X-Title': 'okship AI Visibility Radar'
      },
      body: JSON.stringify(body)
    },
    params.timeoutMs ?? 18000
  );

  const latency = Date.now() - t0;
  if (!res.ok || !res.data) {
    const status: VisibilityEngineProbe['status'] =
      res.status === 402 ? 'no_credits' : res.status === 429 ? 'rate_limited' : 'error';
    return {
      id: params.id,
      label: params.label,
      model: params.model,
      mode: params.mode,
      status,
      mentioned: false,
      rank: null,
      competitors: [],
      citations: [],
      verdict:
        status === 'no_credits'
          ? 'Paid web-search credits standby'
          : status === 'rate_limited'
            ? 'Upstream rate-limited'
            : `Unavailable (HTTP ${res.status || 'timeout'})`,
      latency_ms: latency
    };
  }

  const msg = res.data.choices?.[0]?.message;
  const content = msg?.content ?? '';
  if (!content.trim()) {
    return {
      id: params.id,
      label: params.label,
      model: res.data.model ?? params.model,
      mode: params.mode,
      status: 'error',
      mentioned: false,
      rank: null,
      competitors: [],
      citations: [],
      verdict: 'Empty model output',
      latency_ms: latency
    };
  }

  const citationsRaw: string[] = [];
  if (Array.isArray(res.data.citations)) {
    citationsRaw.push(...res.data.citations.filter((c): c is string => typeof c === 'string'));
  }
  for (const ann of msg?.annotations ?? []) {
    if (ann?.url_citation?.url) citationsRaw.push(ann.url_citation.url);
  }
  const citations = [...new Set(citationsRaw)].slice(0, 8);

  const { recommendations, summary } = parseRecommendationsFromText(content);
  let rank: number | null = null;
  for (let i = 0; i < recommendations.length; i++) {
    const rec = recommendations[i]!;
    if (matchesTargetBrand(`${rec.name} ${rec.domain}`, params.domain, params.brand)) {
      rank = i + 1;
      break;
    }
  }
  const mentioned = rank !== null || matchesTargetBrand(content, params.domain, params.brand);
  const competitors = recommendations.filter(
    (rec) => !matchesTargetBrand(`${rec.name} ${rec.domain}`, params.domain, params.brand)
  );

  const verdict = mentioned
    ? rank
      ? `Recommended at #${rank} of ${recommendations.length}`
      : 'Mentioned in AI response'
    : competitors.length > 0
      ? `Not mentioned — recommended ${competitors.slice(0, 3).map((c) => c.name).join(', ')} instead`
      : summary || 'Not mentioned in AI response';

  return {
    id: params.id,
    label: params.label,
    model: res.data.model ?? params.model,
    mode: params.mode,
    status: 'ok',
    mentioned,
    rank,
    competitors,
    citations,
    verdict,
    latency_ms: latency
  };
}

export function buildVisibilityFixPrompt(result: Omit<VisibilityRadarResult, 'fix_prompt'>): string {
  const lines: string[] = [
    `Improve AI Search Visibility (GEO) and Launch Readiness for ${result.brand} (${result.final_url}).`,
    `Current AI Visibility Score: ${result.visibility_score}/100 (Grade ${result.visibility_grade}) · Technical Audit: ${result.technical_audit.score}/100 · External Authority: ${result.external_authority.authority_score}/100.`,
    `Target Buyer Query: "${result.buyer_query}"`,
    ''
  ];

  if (result.mention_summary.engines_checked > 0 && result.mention_summary.engines_mentioned === 0) {
    lines.push(
      `PROBLEM: ${result.brand} was mentioned by 0/${result.mention_summary.engines_checked} live AI engines for this buyer query.`
    );
  }

  if (result.top_competitors.length > 0) {
    const compNames = result.top_competitors
      .slice(0, 4)
      .map((c) => (c.domain ? `${c.name} (${c.domain})` : c.name))
      .join(', ');
    lines.push(`AI & community sources currently recommend these competitors instead: ${compNames}.`);
    lines.push(
      `ACTION 1 (Comparison & Entity SEO): Create dedicated factual comparison pages (e.g. /vs/${result.top_competitors[0]!.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}) plus a clear pricing & FAQ section with JSON-LD SoftwareApplication + FAQPage schema so ChatGPT, Perplexity, and Claude can cite ${result.brand} directly.`
    );
  }

  const failing = result.technical_audit.checks.filter((c) => !c.pass);
  if (failing.length > 0) {
    lines.push('', `ACTION 2 (Fix ${failing.length} failing technical AI-discoverability & launch checks):`);
    for (const fc of failing.slice(0, 8)) {
      lines.push(`- [${fc.category}] ${fc.title}: ${fc.fix}`);
    }
  }

  if (result.external_authority.hacker_news.domain_mentions === 0) {
    lines.push(
      '',
      'ACTION 3 (Off-Site Citations): Publish a technical Show HN / GitHub README / directory listing referencing ' +
        result.final_url +
        ' with clear benchmark metrics so AI retrieval engines index third-party citations.'
    );
  }

  lines.push(
    '',
    `After deploying fixes, re-test your live visibility and score at https://okship.vyrakit.com/report/${result.domain} or via remote MCP tool check_ai_visibility (https://okship.vyrakit.com/mcp).`
  );
  return lines.join('\n');
}

export async function runVisibilityRadar(input: VisibilityRadarInput): Promise<VisibilityRadarResult> {
  const technicalAudit = input.existingAudit ?? (await runAudit(input.url, input.auditOptions));
  const finalUrl = technicalAudit.final_url || technicalAudit.url;
  const domain = cleanHost(finalUrl);

  // Fast single HTML peek for title/description/h1 (best-effort; SSRF already validated by runAudit)
  let htmlSnippet = '';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(finalUrl, {
      headers: { 'User-Agent': 'okship-radar/1.0 (+https://okship.vyrakit.com)' },
      signal: ctrl.signal
    });
    clearTimeout(t);
    if (res.ok) {
      htmlSnippet = (await res.text()).slice(0, 48_000);
    }
  } catch {
    // ignore; fall back to domain
  }

  const signals = extractPageSignals(htmlSnippet, domain);
  const customQuery = input.query?.trim();
  const category = customQuery ? customQuery.slice(0, 72) : signals.category;
  const buyerQuery = customQuery
    ? /^what\b|^best\b|^top\b|^which\b/i.test(customQuery)
      ? customQuery
      : `What are the best ${customQuery} tools in 2026?`
    : `What are the best ${signals.category} tools in 2026?`;

  // Run external authority probes + LLM probes in parallel!
  const authorityPromise = probeExternalAuthority(domain, signals.brand, category, input.githubToken);

  let engines: VisibilityEngineProbe[] = [];
  let paidCreditsExhausted = false;
  let paidCallsMade = 0;
  let probeMode: VisibilityRadarResult['probe_mode'] = 'external_authority_only';
  let probeModeNote =
    'External authority & 23-check AI-readiness completed (LLM simulation unavailable without API key).';

  const apiKey = input.openRouterApiKey?.trim();
  if (apiKey) {
    if (input.allowPaidWebSearch) {
      paidCallsMade = PAID_WEB_MODELS.length;
      const paidResults = await Promise.all(
        PAID_WEB_MODELS.map((m) =>
          probeSingleModel({
            id: m.id,
            label: m.label,
            model: m.model,
            mode: 'live_web_search',
            apiKey,
            buyerQuery,
            domain,
            brand: signals.brand,
            maxTokens: 450,
            timeoutMs: 18000
          })
        )
      );
      const okPaid = paidResults.filter((r) => r.status === 'ok');
      paidCreditsExhausted = paidResults.some((r) => r.status === 'no_credits');

      if (okPaid.length > 0) {
        engines = paidResults;
        probeMode = 'multi_engine_web_search';
        probeModeNote = `Live web-search simulation across ${okPaid.length}/${PAID_WEB_MODELS.length} frontier AI engines + real HN/GitHub/Wikidata authority signals.`;
      } else {
        // Automatic zero-cost fallback to live openrouter/free model
        const freeProbe = await probeSingleModel({
          id: 'open-llm',
          label: 'Live AI Buyer Simulation (OpenRouter)',
          model: 'openrouter/free',
          mode: 'open_llm',
          apiKey,
          buyerQuery,
          domain,
          brand: signals.brand,
          maxTokens: 900,
          timeoutMs: 18000
        });
        engines = [freeProbe];
        if (freeProbe.status === 'ok') {
          probeMode = 'free_llm_plus_authority';
          probeModeNote = paidCreditsExhausted
            ? 'Live AI simulation (openrouter/free) + real HN/GitHub/Wikidata citations (4-engine paid web search auto-activates when OpenRouter credits are topped up).'
            : 'Live AI simulation (openrouter/free) + real HN/GitHub/Wikidata citations.';
        } else {
          probeMode = 'external_authority_only';
          probeModeNote = 'External citation authority (HN/GitHub/Wikidata/Archive) + 23-check technical audit completed (upstream free LLM busy).';
        }
      }
    } else {
      const freeProbe = await probeSingleModel({
        id: 'open-llm',
        label: 'Live AI Buyer Simulation (OpenRouter)',
        model: 'openrouter/free',
        mode: 'open_llm',
        apiKey,
        buyerQuery,
        domain,
        brand: signals.brand,
        maxTokens: 900,
        timeoutMs: 18000
      });
      engines = [freeProbe];
      if (freeProbe.status === 'ok') {
        probeMode = 'free_llm_plus_authority';
        probeModeNote =
          'Live AI simulation (openrouter/free) + real HN/GitHub/Wikidata citations.';
      } else {
        probeMode = 'external_authority_only';
        probeModeNote =
          'External citation authority (HN/GitHub/Wikidata/Archive) + 23-check technical audit completed.';
      }
    }
  }

  const externalAuthority = await authorityPromise;

  // Aggregate competitors from LLM probes + HN category leaders + GitHub leaders
  const compMap = new Map<string, VisibilityCompetitor>();
  const addComp = (c: Omit<VisibilityCompetitor, 'mentions'>) => {
    const key = (c.domain || c.name).toLowerCase().replace(/^www\./, '').trim();
    if (!key || matchesTargetBrand(`${c.name} ${c.domain}`, domain, signals.brand)) return;
    const prev = compMap.get(key);
    if (prev) {
      prev.mentions += 1;
      if (!prev.source.includes(c.source)) prev.source = `${prev.source}, ${c.source}`;
      if (!prev.domain && c.domain) prev.domain = c.domain;
    } else {
      compMap.set(key, { ...c, mentions: 1 });
    }
  };

  for (const eng of engines) {
    if (eng.status !== 'ok') continue;
    for (const c of eng.competitors) {
      addComp({
        name: c.name,
        domain: c.domain,
        reason: c.reason || `Recommended by ${eng.label}`,
        source: eng.label,
        url: c.domain ? `https://${c.domain}` : undefined
      });
    }
  }
  for (const hn of externalAuthority.hacker_news.category_leaders) {
    addComp({
      name: hn.domain.split('.')[0] ? hn.domain.split('.')[0]![0]!.toUpperCase() + hn.domain.split('.')[0]!.slice(1) : hn.domain,
      domain: hn.domain,
      reason: `Discussed on Hacker News (${hn.points} pts): ${hn.title}`,
      source: 'Hacker News',
      url: hn.url
    });
  }
  for (const gh of externalAuthority.github.category_repos.slice(0, 3)) {
    const hpDomain = gh.homepage ? cleanHost(gh.homepage) : '';
    addComp({
      name: gh.full_name.split('/')[1] || gh.full_name,
      domain: hpDomain || `github.com/${gh.full_name}`,
      reason: `${gh.stars.toLocaleString()}★ on GitHub — ${gh.description || 'popular open-source alternative'}`,
      source: 'GitHub',
      url: gh.homepage || gh.url
    });
  }

  const topCompetitors = [...compMap.values()]
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 8);

  const okEngines = engines.filter((e) => e.status === 'ok');
  const mentionedEngines = okEngines.filter((e) => e.mentioned);
  const mentionRatePct =
    okEngines.length > 0 ? Math.round((mentionedEngines.length / okEngines.length) * 100) : 0;
  const ranks = mentionedEngines
    .map((e) => e.rank)
    .filter((r): r is number => typeof r === 'number' && r > 0);
  const bestRank = ranks.length > 0 ? Math.min(...ranks) : null;

  const techAiPct = Math.round(
    (technicalAudit.category_scores.ai_discovery.earned /
      Math.max(1, technicalAudit.category_scores.ai_discovery.possible)) *
      60 +
      technicalAudit.score * 0.4
  );

  const visibilityScore =
    okEngines.length > 0
      ? Math.round(mentionRatePct * 0.45 + externalAuthority.authority_score * 0.3 + techAiPct * 0.25)
      : Math.round(externalAuthority.authority_score * 0.55 + techAiPct * 0.45);

  const keyGaps: string[] = [];
  if (okEngines.length > 0 && mentionedEngines.length === 0) {
    const compNames = topCompetitors
      .slice(0, 3)
      .map((c) => c.name)
      .join(', ');
    keyGaps.push(
      `Not recommended in live AI buyer simulation (0/${okEngines.length} engines)${compNames ? ` — AI recommended ${compNames} instead` : ''}.`
    );
  }
  if (externalAuthority.hacker_news.domain_mentions === 0) {
    keyGaps.push('0 Hacker News discussions citing your domain — AI search engines heavily weight HN & community threads.');
  }
  if (!externalAuthority.wikidata.found) {
    keyGaps.push(`No Wikidata entity found for "${signals.brand}" — add Organization JSON-LD with sameAs links to anchor entity recognition.`);
  }
  const hasLlms = technicalAudit.checks.find((c) => c.id === 'ai.llms_txt')?.pass;
  if (!hasLlms) {
    keyGaps.push('Missing /llms.txt — AI agents and search crawlers lack a machine-readable map of your product and pricing.');
  }
  const hasMd = technicalAudit.checks.find((c) => c.id === 'ai.markdown_negotiation')?.pass;
  if (!hasMd) {
    keyGaps.push('No Accept: text/markdown response — LLM fetchers waste context tokens parsing raw HTML instead of clean Markdown.');
  }

  const partial: Omit<VisibilityRadarResult, 'fix_prompt'> = {
    domain,
    brand: signals.brand,
    url: technicalAudit.url,
    final_url: finalUrl,
    checked_at: new Date().toISOString(),
    category,
    buyer_query: buyerQuery,
    page_title: signals.title,
    page_description: signals.description,
    probe_mode: probeMode,
    probe_mode_note: probeModeNote,
    paid_credits_exhausted: paidCreditsExhausted,
    paid_calls_made: paidCallsMade,
    visibility_score: Math.max(0, Math.min(100, visibilityScore)),
    visibility_grade: toGrade(visibilityScore),
    mention_summary: {
      engines_checked: okEngines.length,
      engines_mentioned: mentionedEngines.length,
      mention_rate_pct: mentionRatePct,
      best_rank: bestRank
    },
    engines,
    top_competitors: topCompetitors,
    external_authority: externalAuthority,
    technical_audit: technicalAudit,
    key_gaps: keyGaps
  };

  return {
    ...partial,
    fix_prompt: buildVisibilityFixPrompt(partial)
  };
}

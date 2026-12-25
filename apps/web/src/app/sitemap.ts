import type { MetadataRoute } from 'next';
import { ERROR_CODE_LIST } from '@okship/protocol';
import { DOC_PAGES } from '@/lib/content';
import { getLeaderboardDomain, LEADERBOARD_ENTRIES } from '@/lib/leaderboard-data';
import { COMPETITORS } from '@/app/vs/[competitor]/page';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://okship.vyrakit.com';
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, priority: 1 },
    { url: `${base}/leaderboard`, lastModified: now, priority: 0.95 },
    { url: `${base}/demo`, lastModified: now, priority: 0.9 },
    { url: `${base}/docs`, lastModified: now, priority: 0.9 },
    { url: `${base}/audit`, lastModified: now, priority: 0.9 },
    { url: `${base}/stats`, lastModified: now, priority: 0.85 },
    { url: `${base}/pricing`, lastModified: now, priority: 0.8 },
    { url: `${base}/privacy`, lastModified: now, priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, priority: 0.4 },
    { url: `${base}/refund`, lastModified: now, priority: 0.4 },
    ...COMPETITORS.map((c) => ({
      url: `${base}/vs/${c.slug}`,
      lastModified: now,
      priority: 0.85
    })),
    ...LEADERBOARD_ENTRIES.map((e) => ({
      url: `${base}/report/${getLeaderboardDomain(e)}`,
      lastModified: now,
      priority: 0.8
    })),
    ...DOC_PAGES.map((d) => ({ url: `${base}/docs/${d.slug}`, lastModified: now, priority: 0.7 })),
    ...ERROR_CODE_LIST.map((e) => ({ url: `${base}/errors/${e.code}`, lastModified: now, priority: 0.4 }))
  ];
}

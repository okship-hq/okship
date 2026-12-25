import type { Metadata } from 'next';
import { LeaderboardClient } from '@/components/LeaderboardClient';

export const metadata: Metadata = {
  title: '2026 AI Discoverability & Launch Readiness Leaderboard (67 Sites) — okship',
  description:
    'Live deterministic 100-point audit of 67 famous SaaS boilerplates, AI dev tools, and developer infra sites (Vercel, Supabase, Cursor, GitHub, Next.js, Stripe, OpenAI, ShipFast, Makerkit). Benchmark your own site free.'
};

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}

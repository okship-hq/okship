import type { Metadata } from 'next';
import { LeaderboardClient } from '@/components/LeaderboardClient';

export const metadata: Metadata = {
  title: '2026 AI Discoverability & Launch Readiness Leaderboard — okship',
  description:
    'Live deterministic 100-point audit of 30 famous SaaS boilerplates, AI dev tools, and developer infra sites (Vercel, Supabase, Cursor, Stripe, OpenAI, ShipFast, Makerkit). Benchmark your own site free.'
};

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}

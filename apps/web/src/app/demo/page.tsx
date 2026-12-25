import type { Metadata } from 'next';
import { DemoPlaygroundClient } from '@/components/DemoPlaygroundClient';

export const metadata: Metadata = {
  title: 'Interactive SaaS Demo — okship',
  description:
    'Test okship v0.4.0 live in your browser: switch Obsidian, Alabaster, and Terminal themes, simulate Stripe/Lemon Squeezy/Paddle/Creem HMAC webhooks, meter AI credits, and inspect Founder Admin.'
};

export default function DemoPage() {
  return <DemoPlaygroundClient />;
}

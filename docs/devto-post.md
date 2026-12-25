---
title: I Audited 30 Top SaaS & AI Dev Sites with an Open-Source MCP Server (0 of 9 Boilerplates Got Grade A)
published: false
description: Deterministic 100-point audit of Vercel, Supabase, Cursor, OpenAI, Stripe, ShipFast & Makerkit — plus an MIT 1-command 9-module AI SaaS CLI built for Claude Code & Cursor.
tags: mcp, ai, nextjs, opensource
canonical_url: https://okship.vyrakit.com/leaderboard
---

When you ship a SaaS in 2026, two things decide whether anyone finds or pays for your product:

1. **Can AI coding agents and AI search engines read your site?** (`/llms.txt`, `GPTBot`/`ClaudeBot`/`PerplexityBot` rules, JSON-LD, and `Accept: text/markdown` content negotiation.)
2. **Can you pass payment processor onboarding and ship a real backend without spending two weekends on glue code?** (Auth + Magic Links, HMAC-verified webhooks, atomic AI credit metering, `/privacy`, `/terms`, `/refund`, and security headers.)

To see how the ecosystem actually stacks up, I ran **okship's deterministic 100-point audit engine** (zero LLM guesswork, 23 live HTTP checks from Vercel US `iad1` via our open-source remote MCP server `https://okship.vyrakit.com/mcp`) across **30 well-known SaaS boilerplates, AI dev tools, and developer infrastructure sites**.

*(For fairness, origins returning Cloudflare/WAF HTTP 403 bot challenges were excluded from the index.)*

## The Surprising Results

Across the 29 external sites measured on **2026-12-25**:

- **Overall average score**: `81.6 / 100` — only **6 out of 29 (21%)** achieved Grade A (`>= 90`): **Clerk (93), OpenRouter (93), Supabase (93), Vercel (93), Cursor (93), and Linear (92)**.
- **Top dev infra teams already adopted AI discovery**: **Vercel, Supabase, Clerk, OpenRouter, Cal.com, Windsurf, Neon, and Resend** all scored **25/25** on AI Discoverability — serving both `/llms.txt` and `Accept: text/markdown`.
- **0 out of 9 competing SaaS boilerplates hit Grade A** (average **`73.9 / 100`**):
  - Makerkit: `84 (B)`
  - Open SaaS: `81 (B)`
  - ShipAny: `78 (C)`
  - ShipFast: `77 (C)` (missing `/llms.txt`, `Accept: text/markdown`, `/refund`, and baseline security headers)
  - supastarter: `76 (C)`
  - Next.js Templates: `76 (C)`
  - Shipped.club: `69 (C)`
  - Saas UI: `64 (D)`
  - Create T3 App: `60 (D)`
- **38% (11/29)** are missing `/llms.txt` — including **OpenAI (72)**, **Anthropic (81)**, **Bolt.new (82)**, **v0 (86)**, **Lemon Squeezy (73)**, and **Paddle (69)**.
- **62% (18/29)** fail `Accept: text/markdown` negotiation (8 of 9 competing boilerplates).
- **76% (22/29)** don't expose a `/refund` route.

You can inspect every failing check, click **Re-audit Live**, or benchmark your own site right next to Vercel, Stripe, and ShipFast (free, no login):

👉 **Live 30-Site Leaderboard**: [okship.vyrakit.com/leaderboard](https://okship.vyrakit.com/leaderboard)

---

## Why We Built okship v0.4.0 (MIT Open Source)

Most SaaS boilerplates ($199–$299) were built as static repos for humans to copy and edit manually. When you let Claude Code, Cursor, or Codex run the launch, two problems show up immediately:

1. Agents ask you to paste sensitive `VERCEL_TOKEN` or `STRIPE_SECRET_KEY` values directly into chat.
2. You still have to hand-wire AI credit metering (without race conditions), streaming LLM endpoints, Magic Links, Founder Admin, and AI-discoverability headers.

**okship v0.4.0** solves both in one command:

```bash
# Zero-install native npx
npx okship-hq/cli init my-saas --stack ai-saas --theme terminal --provider lemonsqueezy --json

# Or install globally via Homebrew (macOS / Linux)
brew install okship-hq/tap/okship
```

That single command scaffolds **68 files and 26 Next.js 16 App Router routes** compiling cleanly out of the box:

- **9 modular blocks**: `db` (Drizzle + Neon Postgres), `auth` (Better Auth: Email/Password + Magic Links + GitHub/Google OAuth), `billing` (Stripe, Lemon Squeezy, Paddle, or Creem with subscriptions + one-time Lifetime Pass + local HMAC webhook simulator), `credits` (atomic SQL `balance >= amount` decrement), `ai` (OpenRouter/OpenAI SSE streaming + `402` paywall), `ui` (3 themes: Obsidian / Alabaster / Terminal + Modal/Toast/Tabs), `email` (Resend), `blog` (Markdown frontmatter + RSS 2.0 + dynamic PNG OG images), and `admin` (KPIs + CSV leads export + bonus credit grants).
- **Zero secrets in chat**: `okship connect vercel|stripe|neon|github` exits with code `20` (`NEEDS_HUMAN_AUTH`) and opens a `127.0.0.1` ephemeral form that stores credentials straight in your OS keychain.
- **Zero-install Remote MCP (`https://okship.vyrakit.com/mcp`)**: Registered on the Official MCP Registry (`io.github.okship-hq/okship`) with 5 read-only tools (`audit_url`, `compare_urls`, `generate_launch_files`, `search_docs`, `get_spec`).

## Try Everything in Your Browser (Zero Install)

- **Interactive 9-Module SaaS Playground** (switch themes, trigger simulated signed webhooks, stream AI credits, inspect Founder Admin): https://okship.vyrakit.com/demo
- **30-Site AI Discoverability Leaderboard**: https://okship.vyrakit.com/leaderboard
- **GitHub (MIT)**: https://github.com/okship-hq/okship

What score did your site get on `/leaderboard`? Drop your score or any feedback on the rubric in the comments!

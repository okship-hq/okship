# 10-Minute Zero-Footgun Production Deployment Guide

Go from zero to a live, revenue-ready, 100/100 AI-discoverable Next.js 16 AI SaaS on Vercel — with exact troubleshooting fixes for every real-world gotcha.

---

## Step 1: Scaffold the Full 9-Module Stack (30 seconds)

```bash
# Zero-install native npx (no curl|sh required)
npx okship-hq/cli init my-saas --brand "My SaaS" --domain "mysaas.com" --stack ai-saas --theme obsidian --provider stripe --json
cd my-saas
npm install
npm run dev
```

*(Swap `--theme obsidian|alabaster|terminal` and `--provider stripe|lemonsqueezy|paddle|creem` anytime.)*

Even **before** setting `DATABASE_URL` or `OPENROUTER_API_KEY`, open `http://localhost:3000`:
- Sign up at `/login` (email/password or Magic Link printed to your server console)
- Stream a test AI completion on `/dashboard` (starts with 25 starter credits, deducts 1 credit atomically)
- Capture a lead on `/` and inspect it on `/admin` (after adding your email to `ADMIN_EMAILS` in `.env.local`)

---

## Step 2: Connect Neon Postgres & Push Tables (2 minutes)

### Option A — Automated via CLI (zero copy-paste into AI chat)
```bash
npx okship-hq/cli connect neon --json   # opens 127.0.0.1 keychain gate
npx okship-hq/cli db setup --json       # creates Neon DB & writes DATABASE_URL to .env.local
npm run db:push                         # pushes all 10 tables (Better Auth + Billing + Credits + Leads)
```

### Option B — Manual Neon Console
1. Create a free project at https://console.neon.tech
2. Copy the pooled connection string (`postgresql://...?sslmode=require`) into `.env.local` as `DATABASE_URL=...`
3. Run `npm run db:push` (or inspect tables visually with `npm run db:studio`).

> **Gotcha avoided**: All 4 Better Auth tables (`user`, `session`, `account`, `verification`), 4 billing/leads tables (`subscriptions`, `orders`, `webhook_events`, `leads`), and 2 AI credit tables (`credit_balances`, `credit_transactions`) live in one canonical `src/db/schema.ts` — no foreign-key ordering headaches.

---

## Step 3: Auth, Magic Links & OAuth Callbacks (2 minutes)

`BETTER_AUTH_SECRET` is auto-generated into `.env.local` when scaffolding. For production on Vercel:

1. Generate a fresh 32-byte production secret: `openssl rand -hex 32` → set `BETTER_AUTH_SECRET` in Vercel Environment Variables.
2. Set `BETTER_AUTH_URL=https://yourdomain.com` (if omitted, `okship v0.4.1` automatically falls back to `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` and populates `trustedOrigins` so you never hit `403 Invalid origin` on Vercel previews!).
3. **Optional GitHub / Google OAuth callback URLs**:
   - GitHub: `https://yourdomain.com/api/auth/callback/github`
   - Google: `https://yourdomain.com/api/auth/callback/google`
4. **Magic Link emails**: Set `RESEND_API_KEY` and `EMAIL_FROM="My SaaS <hello@yourdomain.com>"` after verifying your sending domain in Resend. Without `RESEND_API_KEY`, Magic Links log straight to your server console for instant local testing.

---

## Step 4: Billing Webhooks & Auto-Credit Top-Ups (3 minutes)

### Stripe (fastest — automated)
```bash
npx okship-hq/cli connect stripe --json
npx okship-hq/cli billing setup --price-usd 19 --interval month --domain yourdomain.com --json
```
This creates your Stripe Product, Price, and Webhook endpoint (`/api/webhooks/billing`) and writes `STRIPE_PRICE_ID` + `STRIPE_WEBHOOK_SECRET` straight to `.env.local`.

### Lemon Squeezy / Paddle / Creem
1. Set your provider API key, store/variant or price/product ID, and webhook secret from `.env.example`.
2. Register your webhook endpoint URL: `https://yourdomain.com/api/webhooks/billing`.
3. **Test locally before deploying** using real HMAC-SHA256 signatures:
   ```bash
   npx okship-hq/cli billing simulate --provider lemonsqueezy --user-id <your_user_id> --url http://127.0.0.1:3000/api/webhooks/billing --json
   ```
   Verify the response returns `HTTP 200` with `received: true`, `credits_granted: 500`, and re-running the same event returns `duplicate: true` (zero double-grants!).

---

## Step 5: Live AI Model & Founder Admin (1 minute)

Set these in `.env.local` and Vercel Production Env:
- `OPENROUTER_API_KEY` (or `OPENAI_API_KEY`)
- `AI_MODEL=deepseek/deepseek-chat-v3-0324` (or `anthropic/claude-3.5-sonnet`, `openai/gpt-4o-mini`)
- `ADMIN_EMAILS=you@yourdomain.com` (unlocks `/admin` KPIs, bonus credit grants, and `/api/admin/overview?format=csv`)

---

## Step 6: Deploy to Vercel & Verify 100/100 Launch Audit (2 minutes)

```bash
npx okship-hq/cli deploy --prod --json
npx okship-hq/cli audit --url https://yourdomain.com --min-score 90 --json
```

### Common Production Troubleshooting
| Symptom | Cause | 10-Second Fix |
| --- | --- | --- |
| `403 Invalid origin` on `/api/auth/sign-up/email` | Custom domain differs from `BETTER_AUTH_URL` | Set `BETTER_AUTH_URL=https://yourdomain.com` or add extra domains to `TRUSTED_ORIGINS` (comma-separated). |
| `401 Invalid signature` on `/api/webhooks/billing` | Wrong webhook secret or body modified by proxy | Copy the exact signing secret (`whsec_...`) from Stripe/Lemon Squeezy into Vercel Production Env and redeploy. |
| `403 Admin access required` on `/admin` | Your signed-in email isn't in `ADMIN_EMAILS` | Add your email to `ADMIN_EMAILS` in `.env.local` / Vercel and refresh. |
| Payment processor rejects onboarding | Missing `/refund` or contact email | Already included by okship — update `support@yourdomain.com` in `src/config.ts` and verify with `okship audit`. |

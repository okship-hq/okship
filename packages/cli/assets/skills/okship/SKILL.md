---
name: okship
description: Agent-native SaaS launch control plane. Use when scaffolding, checking, connecting providers (GitHub, Vercel, Cloudflare), deploying, attaching custom domains, auditing SEO/AI-discoverability/compliance, or launching a web app while delegating auth, confirmations, and payments to human approval gates.
---

# okship — Agent Operating Guide

`okship` lets AI coding agents run the full SaaS launch loop while humans only approve auth, high-risk confirmations, and payments.

## Install & Quick Start
```bash
curl -fsSL https://okship.vyrakit.com/install.sh | sh
okship init <slug> --json
okship doctor --json
okship plan --json
```
*(Or install directly via `npm install -g https://github.com/okship-hq/okship/releases/download/v0.3.0/okship-0.3.0.tgz`.)*

## Non-Negotiable Rules
1. **Always pass `--json`** (or use the `okship_*` MCP tools) and parse the `okship: "1"` envelope.
2. **Never ask the user to paste API tokens, passwords, or cookies into chat.** Always run `okship connect <provider> --json`, which opens a localhost ephemeral form writing directly into the OS keychain.
3. **Whenever `status === "needs_human"` (exit codes `20`, `21`, `22`, `23`)**:
   - **STOP your turn immediately** after showing `gate.url` (or `gate.cloud_url` and `gate.user_code`) **verbatim** to the user.
   - Copy `gate.reason` clearly so the human knows what they are approving and its risk level.
   - **Do NOT immediately block on `okship wait` in the same turn** (especially in headless/non-interactive runs). Wait for the user to confirm they are completing the gate, then run `gate.wait_cmd` (`okship wait <gate_id> --json`).
   - Run `gate.resume_cmd` (`okship resume --json`) once approved.
4. **If denied (`E_GATE_DENIED`)**: stop immediately and respect the decision.
5. **Follow `next[]`** where `auto: true`. Always ask before executing entries where `auto: false`.
6. **Before declaring launch complete**: run `okship audit --url <live_url> --json` and fix checks until score >= 90.

## Exit Codes
- `0` OK — continue with `next[]`
- `10` INVALID_INPUT — fix args using `error.fix` and retry
- `11` NOT_INITIALIZED — run `okship init <slug> --json`
- `12` PRECONDITION_FAILED — run `okship doctor --json` or fix failing audit checks
- `20` NEEDS_HUMAN_AUTH — STOP, show `gate.url` verbatim, wait for user reply before polling & resuming
- `21` NEEDS_HUMAN_PAYMENT — reserved for post-beta billing
- `22` NEEDS_HUMAN_CONFIRM — STOP, show `gate.url` verbatim, wait for user reply before polling & resuming
- `23` NEEDS_HUMAN_INPUT — collect human decision, then retry
- `30` PROVIDER_UNAVAILABLE — back off `retry_after_s` seconds and retry
- `31` PROVIDER_REJECTED — inspect `error.provider_message` and fix config
- `40` MANDATE_EXCEEDED — reserved for post-beta spend mandates
- `41` ENTITLEMENT_REQUIRED — reserved for post-beta Pro features

## Standard Launch Workflow
1. `okship init <slug> --brand "Brand" --domain "app.example.com" --json`
2. Add only the modules needed (recommended order: `db` → `auth` → `billing` → `ui` → `email` → `blog`, all free during beta):
   - `okship add db --json` (Neon Postgres + Drizzle: Better Auth tables, subscriptions, orders, webhook idempotency, leads)
   - `okship add auth --json` (Better Auth: Email/Password + GitHub/Google OAuth + sign-out + dashboard billing bar)
   - `okship add billing --provider stripe --json` (or `paddle` | `creem` — Checkout, HMAC webhooks → DB sync, Billing Portal, `getUserEntitlement`)
   - `okship add ui --theme obsidian --json` (or `--theme alabaster` — landing sections, pricing with Monthly/Yearly toggle wired to CheckoutButton, testimonials, lead capture + `/api/leads`, FAQ accordion)
   - `okship add email --json` (Resend + welcome & payment receipt templates)
   - `okship add blog --json` (SEO + Article JSON-LD)
   - Optional automation: `okship db setup --json` (Neon Postgres), `okship billing setup --json` (Stripe product/price/webhook), `okship billing simulate --json` (local HMAC webhook tester)
3. `okship doctor --json`
4. `okship connect vercel --json` → STOP, show `gate.url` verbatim, wait for user reply → `okship wait <id> --json`
5. `okship deploy --prod --json` → STOP, show confirm `gate.url` verbatim, wait for user reply → `okship wait <id> --json` → `okship resume --json`
6. `okship domain add app.example.com --json` (optional)
7. `okship audit --url https://app.example.com --min-score 90 --json` (or `okship audit --fix --json` locally)
8. `okship launch --url https://app.example.com --json`

## MCP
- Local stdio: `okship mcp` (after running `curl -fsSL https://okship.vyrakit.com/install.sh | sh`)
- Remote read-only MCP (no install): `https://okship.vyrakit.com/mcp` (`audit_url`, `compare_urls`, `generate_launch_files`, `search_docs`, `get_spec`)
- Official MCP Registry: `io.github.okship-hq/okship`
- Full protocol spec: `https://okship.vyrakit.com/llms.txt` and `references/protocol.md`.

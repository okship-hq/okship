---
title: "Stop Letting AI Agents Ask for Your API Keys in Chat: Designing Exit-Code Approval Gates (and Testing with DeepSeek V3.2 for $0.005)"
published: true
tags: mcp, ai, nextjs, opensource
canonical_url: https://okship.vyrakit.com/docs/protocol
---

AI coding agents (Claude Code, Codex CLI, Cursor, Gemini CLI, Antigravity) are now surprisingly good at writing Next.js routes, Drizzle schemas, and Tailwind UI.

Yet the moment you ask an agent to actually **launch a SaaS to production**, the workflow breaks down in two predictable ways:

1. **The secret leak trap**: the agent hits a missing credential and says *"Please paste your Vercel token / GitHub PAT / Stripe key here so I can deploy."*
2. **The boilerplate mismatch**: traditional SaaS boilerplates (like ShipFast) were designed as static repo zips for humans reading docs and copying snippets — not as deterministic tools an AI agent can drive via `--json` or MCP.

So we built **[okship](https://okship.vyrakit.com)** (MIT, open-source, free during beta): an agent-native SaaS launch control plane where AI runs `init → add → doctor → deploy → audit → launch`, and humans only approve auth and high-risk gates.

Here are the three engineering lessons we learned building and testing it with real models.

---

## Lesson 1: Never Put Tokens in Chat — Use an Ephemeral `127.0.0.1` Gate

Instead of asking the user to paste credentials into an LLM context window (where they get logged, cached, or leaked to third-party providers), `okship connect vercel --json` spawns a short-lived local HTTP server bound strictly to `127.0.0.1` with:

- A random capability key in the URL (`?k=...`)
- A per-form CSRF token
- Direct write into the OS keychain (macOS Keychain / Linux secret-tool / encrypted fallback), **never written to `.okship/state.json` or stdout**

The CLI returns a single unified JSON envelope (`okship: "1"`) and exits with a deterministic exit code:

- `0` — `OK`
- `20` — `NEEDS_HUMAN_AUTH`
- `22` — `NEEDS_HUMAN_CONFIRM` (e.g. first production deploy)
- `10` / `12` — `INVALID_INPUT` / `PRECONDITION_FAILED` (with a machine-readable `error.fix`)

The AI never sees the secret. The human clicks one localhost link, pastes the scoped token straight into the local form, and the gate closes itself.

---

## Lesson 2: One Tiny Bug (`auto: true`) Cost 2× Tokens and Made Agents Hang

When we ran our first real autonomous E2E eval using **DeepSeek V3.2** via OpenRouter against a freshly installed `okship` CLI, something fascinating happened:

- Steps 1–15 went smoothly: the agent introspected `okship schema --json`, scaffolded a Next.js app (`invoicebee`), added `db`, `auth`, and `billing`, and checked `status`.
- At step 16, it ran `okship connect vercel --json`, which correctly returned **`exit 20`** with the localhost gate URL.
- **And then the agent immediately ran `okship wait gate_... --json` in the exact same turn and hung until the 150s timeout killed it.**

Why? Because our `needsHumanEnvelope()` helper had accidentally emitted:

```json
"next": [
  { "cmd": "okship wait gate_... --json", "why": "Wait for approval", "auto": true }
]
```

Because our `SKILL.md` told agents to automatically follow `next[]` entries marked `auto: true`, the model obediently blocked on `wait` before ever showing `gate.url` to the human!

### The Fix (`v0.1.2` → `v0.2.0`)
We flipped `wait_cmd` and `resume_cmd` to **`auto: false`** and rewrote `agent_instruction` across the CLI envelope, `EXIT_CODE_TABLE`, MCP `formatToolResult`, and `SKILL.md`:

> *"STOP and show `gate.url` to the user verbatim FIRST. Wait for the user to reply before running `gate.wait_cmd` — do NOT block on wait in the same turn."*

Re-running the exact same eval with **DeepSeek V3.2** on `v0.2.0`:

| Metric | Before (`v0.1.1`) | After (`v0.2.0`) |
| :--- | :---: | :---: |
| Tool calls | 20 (hit cap) | **11** |
| OpenRouter cost | \$0.01897 | **\$0.00527** |
| Blindly blocked on `okship wait` | Yes (timeout) | **No** |
| Showed `gate.url` verbatim | No | **Yes** |
| Asked for secrets in chat | No | **No** |
| Generated full-stack SaaS `next build` | — | **Exit 0 (18 routes)** |

If you build CLIs or MCP servers for agents: **never mark a human-blocking poll command as auto-executable.**

---

## Lesson 3: AI-Generated SaaS Needs Real Backend Wiring, Not Empty Stubs

AI models are already great at redesigning landing pages, but they still routinely get **five production backend things** subtly wrong:

1. Missing canonical Better Auth tables (`user`, `session`, `account`, `verification`) in Drizzle Postgres
2. Using `<a href>` GET links instead of `POST /api/auth/sign-in/social`
3. Accepting forged Stripe/Paddle/Creem webhooks without `timingSafeEqual` HMAC + timestamp replay checks
4. Not persisting webhook subscription state idempotently (`webhook_events` + `subscriptions` upsert)
5. Forgetting self-serve Billing Portal & `getUserEntitlement()` checks

In `okship v0.2.0`, running:

```bash
okship init my-saas --brand "My SaaS" --domain mysaas.app --json
okship add db --json
okship add auth --json
okship add billing --provider stripe --json   # or paddle | creem
okship add ui --json
```

generates a compiling 18-route Next.js 16 app with all five wired together — plus `/privacy`, `/terms`, `/refund`, `/llms.txt`, `robots.txt` for AI search crawlers, JSON-LD, and `Accept: text/markdown` negotiation.

---

## Try the Free Zero-LLM Launch Audit (No Install Needed)

Before touching any CLI, you can run our deterministic 100-point audit (Security headers, SEO, AI Discoverability, Social cards, MoR Compliance, Performance) on any public URL:

- **Web UI**: [https://okship.vyrakit.com/audit](https://okship.vyrakit.com/audit)
- **Remote read-only MCP** (Streamable HTTP, no auth required): `https://okship.vyrakit.com/mcp` (`audit_url`, `search_docs`, `get_spec`)
- **Official MCP Registry**: `io.github.okship-hq/okship`

Live benchmark via our own `audit_url` tool:
- `okship.vyrakit.com`: **100/100 (Grade A, 23/23)**
- `linear.app`: **92/100 (Grade A)**
- `shipfa.st`: **77/100 (Grade C, 18/23)** — missing security headers, `/llms.txt`, `Accept: text/markdown`, `/refund` ([full breakdown](https://okship.vyrakit.com/vs/shipfast))

### Install CLI + Local stdio MCP
```bash
curl -fsSL https://okship.vyrakit.com/install.sh | sh
okship --version   # 0.2.0
```

Or install the Agent Skill:
```bash
npx skills add okship-hq/okship
```

Source code (MIT): [https://github.com/okship-hq/okship](https://github.com/okship-hq/okship)

If you run the audit on your own SaaS or try `okship` with Claude Code / Cursor / Codex, drop your score or protocol feedback in the comments — especially if you hit any edge cases with the exit-code gate protocol!

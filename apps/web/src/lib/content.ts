import { COMMAND_SPECS, ERROR_CODE_LIST, EXIT_CODE_TABLE } from '@okship/protocol';

export interface DocPage {
  slug: string;
  title: string;
  summary: string;
  markdown: string;
}

export const PRICING_DATA = {
  currency: 'USD',
  beta: true,
  tiers: [
    {
      id: 'free',
      name: 'Free Beta',
      price_usd: 0,
      billing: 'free',
      summary: 'Full CLI, local stdio MCP, localhost secret gates, remote read-only audit, and beta cloud approvals.',
      features: [
        'okship CLI (MIT open source)',
        'Local stdio MCP + remote read-only MCP (okship.vyrakit.com/mcp)',
        'Localhost ephemeral auth/confirm gates (zero secrets in chat)',
        'Deterministic 100-point SEO, AI-discovery & compliance audit',
        'Optional phone approvals & receipt log during beta'
      ]
    },
    {
      id: 'pro',
      name: 'Pro (Planned)',
      price_usd: null,
      billing: 'waitlist',
      summary: 'One-time blueprint packs, auto-fix audits, multi-provider DNS, and priority cloud approvals.',
      features: [
        'Everything in Free Beta',
        'Production SaaS blueprints (Auth, Billing, i18n, pSEO)',
        'okship audit --fix automated remediation',
        'Extended receipt retention & spend mandates'
      ]
    },
    {
      id: 'team',
      name: 'Team (Planned)',
      price_usd: null,
      billing: 'waitlist',
      summary: 'Multi-approver policies, RBAC, SSO, and exported compliance audit logs.',
      features: [
        'Everything in Pro',
        'Multi-human approval rules & Slack/webhook alerts',
        'Signed Mandate budgets across multiple AI agents'
      ]
    }
  ]
};

export const PRICING_MARKDOWN = `# okship Pricing

> okship is **free during beta**. Billing schemas and exit codes (21, 40, 41) are pre-defined for post-beta Pro and Team plans.

## Free Beta — $0
- okship CLI (MIT open source)
- Local stdio MCP + remote read-only MCP (\`https://okship.vyrakit.com/mcp\`)
- Localhost ephemeral auth/confirm gates (zero secrets in AI chat)
- Deterministic 100-point launch & AI-discoverability audit
- Optional phone approvals & receipts during beta

## Pro (Waitlist)
- Production SaaS blueprints (Auth, Billing, i18n, pSEO)
- Automated \`okship audit --fix\`
- Extended receipts & pre-authorized spend mandates

## Team (Waitlist)
- Multi-approver policies, RBAC, SSO, audit exports

Join the waitlist at https://okship.vyrakit.com/pricing
Machine-readable pricing: https://okship.vyrakit.com/pricing.json
`;

export const SKILL_MARKDOWN = `---
name: okship
description: Agent-native SaaS launch control plane. Use when scaffolding, checking, connecting providers (GitHub, Vercel, Cloudflare), deploying, attaching custom domains, auditing SEO/AI-discoverability/compliance, or launching a web app while delegating auth, confirmations, and payments to human approval gates.
---

# okship — Agent Operating Guide

## Quick Start
\`\`\`bash
# Zero-install via native npx (no global install or shell script required)
npx okship-hq/cli init <slug> --stack ai-saas --json

# Or install globally via Homebrew (macOS / Linux) or npm:
brew install okship-hq/tap/okship
# npm install -g okship-hq/cli
okship doctor --json
okship plan --json
\`\`\`

## Hard Rules
1. Always pass \`--json\` (or call \`okship_*\` MCP tools) and parse the \`okship: "1"\` envelope.
2. Never ask humans to paste API tokens, passwords, or cookies into chat. Run \`okship connect <provider> --json\`.
3. When \`status === "needs_human"\` (exit \`20\`, \`21\`, \`22\`, \`23\`), **STOP and show \`gate.url\` verbatim to the user FIRST**. Wait for the user to reply before running \`gate.wait_cmd\` — do NOT block on \`okship wait\` in the same turn. Once approved, run \`gate.resume_cmd\`.
4. Respect denials (\`E_GATE_DENIED\`) immediately.
5. Run \`okship audit --url <live_url> --min-score 90 --json\` before declaring launch complete.

## Standard Commands
- \`okship init <slug> --stack ai-saas --theme obsidian --provider stripe --json\` — 1-command full 9-module AI SaaS (or \`--stack minimal|saas\`)
- \`okship add ui|db|auth|billing|email|blog|credits|ai|admin --json\` — modular SaaS blocks (all free during beta; \`--provider stripe|lemonsqueezy|paddle|creem\`, \`--theme obsidian|alabaster|terminal\`)
- \`okship db setup --json\` / \`okship billing setup --json\` / \`okship billing simulate --json\` — Neon Postgres, Stripe product/price/webhook, and local HMAC simulator
- \`okship audit --fix --json\` — auto-create missing SEO, AI-discovery, and compliance files

## MCP
- Local stdio (zero install): \`npx -y okship-hq/cli mcp\` (or \`okship mcp\` after \`brew install okship-hq/tap/okship\`)
- Remote read-only (no install): \`https://okship.vyrakit.com/mcp\` (\`check_ai_visibility\`, \`audit_url\`, \`compare_urls\`, \`generate_launch_files\`, \`search_docs\`, \`get_spec\`)
- Official MCP Registry: \`io.github.okship-hq/okship\`
`;

export const LLMS_TXT = `# okship

> okship is an AI Search Visibility Radar (GEO) and agent-native SaaS launch control plane. Measure whether AI models, Hacker News, GitHub, and Wikidata recommend your product vs competitors, run a 23-check AI discoverability audit, and let AI coding agents ship fixes via CLI or MCP.

## Quickstart for AI Agents
- [Live AI Visibility Radar API](https://okship.vyrakit.com/api/v1/visibility): POST \`{ "url": "https://your-site.com", "query": "optional buyer query" }\` for live AI mention rate, competitors surfaced, HN/GitHub/Wikidata authority, and 1-click Cursor fix prompt
- [2026 AI Discoverability Leaderboard](https://okship.vyrakit.com/leaderboard): Deterministic 100-point benchmark of 67 SaaS boilerplates, AI tools & dev infra sites
- [Interactive 9-Module SaaS Demo](https://okship.vyrakit.com/demo): Live browser playground (3 themes, 4 billing providers, atomic AI credits, Founder Admin)
- [SKILL.md](https://okship.vyrakit.com/SKILL.md): Agent operating guide (installable via \`npx skills add okship-hq/okship\`)
- [Quickstart](https://okship.vyrakit.com/docs/quickstart.md): End-to-end launch workflow
- [Protocol Spec](https://okship.vyrakit.com/docs/protocol.md): Envelope schema, exit codes, and human gates

## Machine Endpoints
- [Remote Read-Only MCP](https://okship.vyrakit.com/mcp): Streamable HTTP (\`check_ai_visibility\`, \`audit_url\`, \`compare_urls\`, \`generate_launch_files\`, \`search_docs\`, \`get_spec\`)
- [A2A Agent Card](https://okship.vyrakit.com/.well-known/agent-card.json): Capabilities and skill manifest
- [MCP Discovery Metadata](https://okship.vyrakit.com/.well-known/mcp.json): Registry identifier \`io.github.okship-hq/okship\`
- [OpenAPI 3.1](https://okship.vyrakit.com/openapi.json): Cloud API specification
- [Pricing JSON](https://okship.vyrakit.com/pricing.json): Machine-readable plans (free during beta)
- [Full Context](https://okship.vyrakit.com/llms-full.txt): Complete documentation in one Markdown file

## Docs
- [10-Min Deploy Guide](https://okship.vyrakit.com/docs/deploy.md): Zero-footgun Neon, Better Auth, OAuth, Stripe/Lemon Squeezy & Vercel production checklist
- [Commands](https://okship.vyrakit.com/docs/commands.md): CLI command reference
- [MCP Setup](https://okship.vyrakit.com/docs/mcp.md): Local and remote MCP configuration
- [Audit Scoring](https://okship.vyrakit.com/docs/audit.md): Deterministic 100-point rubric
- [Error Codes](https://okship.vyrakit.com/docs/errors.md): Error registry and fixes
`;

export const DOC_PAGES: DocPage[] = [
  {
    slug: 'quickstart',
    title: 'Quickstart',
    summary: 'Give your AI agent one prompt and ship an audit-ready SaaS in minutes.',
    markdown: `# okship Quickstart

Give this prompt to Claude Code, Codex CLI, Cursor, Gemini CLI, or Antigravity:

\`\`\`text
Use \`npx okship-hq/cli\` and read https://okship.vyrakit.com/SKILL.md.
Ship my app; only stop and give me the approval URL verbatim when human authorization is required.
\`\`\`

## Zero-Install & Global Install
\`\`\`bash
# 1. Zero-install native npx (works everywhere Node >= 20 is installed)
npx okship-hq/cli init my-saas --stack ai-saas --json

# 2. Homebrew (macOS / Linux)
brew install okship-hq/tap/okship

# 3. Global npm install directly from GitHub
npm install -g okship-hq/cli
\`\`\`

## Step-by-step
1. \`okship init my-app --brand "My App" --domain "app.example.com" --stack ai-saas --theme terminal --provider lemonsqueezy --json\` (or \`--stack minimal|saas\`)
2. Or compose modules individually: \`okship add ui|db|auth|billing|email|blog|credits|ai|admin --json\` (all free during beta)
3. \`okship doctor --json\`
4. \`okship connect vercel --json\` — opens a localhost gate on \`127.0.0.1\`. Paste your scoped token directly into the browser form; it goes into your OS keychain and never enters AI chat.
5. \`okship deploy --prod --json\` — pauses at a human confirm gate on the first production deploy.
6. \`okship audit --url https://app.example.com --min-score 90 --json\`
7. \`okship launch --url https://app.example.com --json\`
`
  },
  {
    slug: 'deploy',
    title: '10-Minute Production Deploy Guide',
    summary: 'Step-by-step zero-footgun guide for Neon Postgres, Better Auth + OAuth, Stripe/Lemon Squeezy webhooks, OpenRouter AI, and Vercel.',
    markdown: `# 10-Minute Zero-Footgun Production Deploy Guide

## 1. Scaffold in 1 command
\`\`\`bash
npx okship-hq/cli init my-saas --brand "My SaaS" --domain "mysaas.com" --stack ai-saas --theme obsidian --provider stripe --json
cd my-saas && npm install && npm run dev
\`\`\`

## 2. Connect Neon Postgres & push schema
\`\`\`bash
npx okship-hq/cli connect neon --json
npx okship-hq/cli db setup --json
npm run db:push
\`\`\`
All 10 tables (Better Auth + subscriptions + orders + webhook_events + leads + credit_balances + credit_transactions) push in one command.

## 3. Auth, Magic Links & Vercel trustedOrigins
- Set \`BETTER_AUTH_SECRET\` (\`openssl rand -hex 32\`) and \`BETTER_AUTH_URL=https://yourdomain.com\` in Vercel.
- \`okship v0.4.1\` automatically adds \`VERCEL_PROJECT_PRODUCTION_URL\` and \`VERCEL_URL\` to \`trustedOrigins\` and enables signed \`cookieCache\`, preventing \`403 Invalid origin\` and serverless session drops.
- OAuth callbacks: \`https://yourdomain.com/api/auth/callback/github\` and \`/google\`.

## 4. Billing Webhooks & Automatic AI Credit Grants
- Stripe one-command setup: \`npx okship-hq/cli billing setup --price-usd 19 --interval month --domain yourdomain.com --json\`
- Register webhook URL: \`https://yourdomain.com/api/webhooks/billing\`
- Local signed HMAC test: \`npx okship-hq/cli billing simulate --provider lemonsqueezy --user-id <uid> --url http://127.0.0.1:3000/api/webhooks/billing --json\`
- Paid orders & active subscriptions automatically grant **+500 credits** (or **+2,000** for $100+ Lifetime Pass), guarded by \`webhook_events\` idempotency.

## 5. Live AI & Founder Admin
- Set \`OPENROUTER_API_KEY\` (or \`OPENAI_API_KEY\`) and \`ADMIN_EMAILS=you@yourdomain.com\` in Vercel.
- Deploy & audit: \`npx okship-hq/cli deploy --prod --json && npx okship-hq/cli audit --url https://yourdomain.com --min-score 90 --json\`
`
  },
  {
    slug: 'protocol',
    title: 'Protocol & Human Gates',
    summary: 'Unified JSON envelope, deterministic exit codes, and Human-in-the-Loop approval gates.',
    markdown: `# okship Protocol (v1)

Every CLI command (\`--json\`), MCP tool (\`structuredContent\`), and HTTP endpoint returns the same envelope:

\`\`\`json
{
  "okship": "1",
  "status": "ok | needs_human | failed | in_progress",
  "command": "deploy",
  "run_id": "run_...",
  "data": {},
  "gate": null,
  "next": [{ "cmd": "okship audit --json", "why": "Verify launch readiness", "auto": true }],
  "warnings": [],
  "error": null,
  "meta": { "duration_ms": 120, "cli_version": "0.4.1", "dry_run": false }
}
\`\`\`

## Exit Codes
${EXIT_CODE_TABLE.map((e) => `- \`${e.code}\` **${e.name}** — ${e.description} (${e.agentAction})`).join('\n')}
`
  },
  {
    slug: 'commands',
    title: 'CLI Commands',
    summary: 'Complete reference for all okship commands and global flags.',
    markdown: `# CLI Commands

Global flags: \`--json\`, \`--ndjson\`, \`--non-interactive\`, \`--dry-run\`, \`--yes\` (low-risk only), \`--cwd <dir>\`, \`--verbose\`.

${COMMAND_SPECS.map((c) => `## \`okship ${c.name}\`\n${c.summary}\n- Mutates remote: \`${c.mutates_remote}\`\n- Possible gates: ${c.possible_gates.length ? c.possible_gates.join(', ') : 'none'}`).join('\n\n')}
`
  },
  {
    slug: 'mcp',
    title: 'MCP Server Setup',
    summary: 'Connect local stdio MCP or the remote read-only Streamable HTTP server.',
    markdown: `# MCP Server Setup

Official MCP Registry name: \`io.github.okship-hq/okship\`.
Glama listings: [Glama MCP Server](https://glama.ai/mcp/servers/okship-hq/okship) · [Glama Remote Connector](https://glama.ai/mcp/connectors/io.github.okship-hq/okship).

## Local stdio MCP (full control)
Zero-install via \`npx\` (or install globally via \`brew install okship-hq/tap/okship\`):

\`\`\`json
{
  "mcpServers": {
    "okship": {
      "command": "npx",
      "args": ["-y", "okship-hq/cli", "mcp"]
    }
  }
}
\`\`\`

## Remote read-only MCP (no install)
Endpoint: \`https://okship.vyrakit.com/mcp\` (Streamable HTTP)

Available tools:
- \`audit_url\` — deterministic 100-point audit on any public HTTPS URL (returns ready-to-paste AI \`fix_prompt\`)
- \`compare_urls\` — benchmark two URLs side-by-side with category deltas and exact gaps
- \`generate_launch_files\` — return 7 drop-in files (\`llms.txt\`, \`robots.txt\`, \`proxy.ts\`, security headers, legal pages)
- \`search_docs\` — search commands, docs, and error codes
- \`get_spec\` — retrieve the v1 protocol specification
`
  },
  {
    slug: 'audit',
    title: 'Audit Scoring Rubric',
    summary: 'Zero-LLM deterministic 100-point rubric covering security, SEO, AI discovery, social, compliance, and perf.',
    markdown: `# Audit Scoring Rubric (100 Points)

- **Security & Reachability (20 pts)**: HTTPS, HTTP 200, HSTS, security headers
- **SEO Basics (20 pts)**: title, meta description, canonical, H1, robots.txt, sitemap.xml
- **AI Discoverability (25 pts)**: \`llms.txt\`, AI search crawlers allowed, JSON-LD, \`Accept: text/markdown\` negotiation
- **Social Cards (10 pts)**: Open Graph tags, Twitter card
- **Compliance Ready (15 pts)**: \`/privacy\`, \`/terms\`, \`/refund\`, visible contact signal (essential for Paddle/Stripe review)
- **Performance (10 pts)**: TTFB, lean HTML size, no blocking head scripts

Test any site without installing anything at https://okship.vyrakit.com/audit or via the remote MCP tool \`audit_url\`.
`
  },
  {
    slug: 'errors',
    title: 'Error Codes',
    summary: 'Machine-readable error registry with concrete AI fix instructions.',
    markdown: `# Error Codes

${ERROR_CODE_LIST.map((e) => `## \`${e.code}\` (exit \`${e.exit_code}\`)\n**${e.title}**\n- Retryable: \`${e.retryable}\`\n- Fix: ${e.fix}`).join('\n\n')}
`
  },
  {
    slug: 'discovery',
    title: 'AI Discovery Surfaces',
    summary: 'Every machine-readable endpoint published by okship.vyrakit.com.',
    markdown: `# AI Discovery Surfaces

- \`/llms.txt\` — concise context map
- \`/llms-full.txt\` — full documentation bundle
- \`/SKILL.md\` — Agent Skills standard instructions
- \`/.well-known/agent-card.json\` — A2A Agent Card
- \`/.well-known/mcp.json\` — MCP endpoint metadata
- \`/openapi.json\` — OpenAPI 3.1 schema
- \`/schema/v1/{envelope,gate,mandate,entitlement,state,audit}.json\` — JSON Schemas
- \`/pricing.json\` and \`/pricing.md\` — machine-readable pricing
- \`Accept: text/markdown\` content negotiation on docs and landing pages
`
  }
];

export function getDocBySlug(slug: string): DocPage | undefined {
  return DOC_PAGES.find((d) => d.slug === slug);
}

export function buildLlmsFullTxt(): string {
  return [
    LLMS_TXT,
    '---',
    SKILL_MARKDOWN,
    ...DOC_PAGES.map((d) => `---\n${d.markdown}`),
    `---\n${PRICING_MARKDOWN}`
  ].join('\n\n');
}

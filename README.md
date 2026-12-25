# okship

[![okship MCP server](https://glama.ai/mcp/servers/okship-hq/okship/badges/score.svg)](https://glama.ai/mcp/servers/okship-hq/okship) [![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-okship-hq-okship-2df6cab0/badge.svg)](https://www.tensorblock.co/mcp/servers/github-okship-hq-okship-2df6cab0) [![okship AI Ready](https://okship.vyrakit.com/api/v1/badge/domain/okship.vyrakit.com.svg)](https://okship.vyrakit.com/report/okship.vyrakit.com) [![Live 100/100 Demo](https://okship.vyrakit.com/api/v1/badge/domain/okship-showcase.vercel.app.svg)](https://okship-showcase.vercel.app)

**Agent-native SaaS launch control plane.** AI runs `init → add → doctor → deploy → audit → launch`. Humans only approve auth, confirmations, and (post-beta) payments.

> Give this prompt to Claude Code, Codex CLI, Cursor, Gemini CLI, or Antigravity:
> ```text
> Use `npx okship-hq/cli` and read https://okship.vyrakit.com/SKILL.md. Ship my app; only stop and give me the approval URL verbatim when human authorization is required.
> ```

## Why okship?
- **One engine, three surfaces**: CLI (`--json` / `--ndjson`), local stdio & remote Streamable HTTP MCP, and HTTP API share the exact same Zod v4 protocol envelope.
- **Human gates, zero secrets in chat**: `okship connect` opens a localhost ephemeral form writing directly to your OS keychain (never into AI chat or cloud storage).
- **Fixed exit codes**: `0` OK · `10` input · `20` auth gate · `21` payment gate (reserved) · `22` confirm gate · `23` input gate · `40` mandate exceeded (reserved).
- **Deterministic zero-LLM audit**: 100-point check across security, SEO, AI discoverability (`llms.txt`, AI crawlers, JSON-LD, Markdown negotiation), social cards, compliance, and performance.
- **Production AI SaaS stack in 1 command (`--stack ai-saas`)**: 9 modular blocks (`db`, `auth` w/ Magic Links + `cookieCache`, `billing` w/ Stripe + Lemon Squeezy + Paddle + Creem + webhook auto-credit grants, atomic `credits`, streaming `ai`, 3-theme `ui`, `email`, Markdown `blog` w/ RSS & per-post OG cards, and Founder `admin` w/ CSV export).
- **Real dogfooded live showcase (zero manual edits, 100/100 live audit)**: Try signing up & streaming real AI at [okship-showcase.vercel.app](https://okship-showcase.vercel.app) · Inspect generated code at [okship-hq/showcase](https://github.com/okship-hq/showcase) · [10-Minute Deploy Guide](https://okship.vyrakit.com/docs/deploy) · [Interactive Playground](https://okship.vyrakit.com/demo) · [67-Site AI Leaderboard](https://okship.vyrakit.com/leaderboard) · [Open Metrics](https://okship.vyrakit.com/stats).
- **Built for discovery**: Official MCP Registry (`io.github.okship-hq/okship`), [Glama MCP Server](https://glama.ai/mcp/servers/okship-hq/okship), Agent Skills (`npx skills add okship-hq/okship`), A2A agent card, OpenAPI 3.1, and `llms.txt`.

## Try okship on Glama

You can inspect okship on [Glama MCP Directory](https://glama.ai/mcp/servers/okship-hq/okship) (and the hosted remote connector at [glama.ai/mcp/connectors/io.github.okship-hq/okship](https://glama.ai/mcp/connectors/io.github.okship-hq/okship)) before installing anything:

- Browse the server's tools (`audit_url`, `compare_urls`, `generate_launch_files`, `search_docs`, `get_spec`, plus 11 local stdio tools) and check its quality score
- Test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Install & Run (Zero `curl | sh` Required)
```bash
# 1. Zero-install native npx (recommended — works everywhere Node >= 20 is installed)
npx okship-hq/cli init my-app --stack ai-saas --theme obsidian --provider stripe --json

# 2. Homebrew (macOS & Linux)
brew install okship-hq/tap/okship

# 3. Global install via npm directly from GitHub
npm install -g okship-hq/cli

# 4. Agent Skill (works across Claude Code, Codex, Cursor, Gemini CLI, Antigravity)
npx skills add okship-hq/okship

# 5. Remote read-only MCP (no install at all)
# https://okship.vyrakit.com/mcp  (official MCP Registry: io.github.okship-hq/okship)
```
*(Fallback release tarball: `npm install -g https://github.com/okship-hq/okship/releases/download/v0.4.1/okship-0.4.1.tgz`.)*

## Status
**Free Beta (v0.4.1)** — MIT licensed. Billing/mandate schemas and exit codes (`21`, `40`, `41`) are reserved for post-beta Pro tiers.

## Development
```bash
npm install
npm run build
npm run generate
npm run test
```

## Security
See [SECURITY.md](./SECURITY.md).

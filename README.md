# okship

[![okship MCP server](https://glama.ai/mcp/servers/okship-hq/okship/badges/score.svg)](https://glama.ai/mcp/servers/okship-hq/okship)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-okship-hq-okship-2df6cab0/badge.svg)](https://www.tensorblock.co/mcp/servers/github-okship-hq-okship-2df6cab0)

**Agent-native SaaS launch control plane.** AI runs `init → add → doctor → deploy → audit → launch`. Humans only approve auth, confirmations, and (post-beta) payments.

> Give this prompt to Claude Code, Codex CLI, Cursor, Gemini CLI, or Antigravity:
> ```text
> Install okship (`curl -fsSL https://okship.vyrakit.com/install.sh | sh`) and read https://okship.vyrakit.com/SKILL.md. Ship my app; only stop and give me the approval URL verbatim when human authorization is required.
> ```

## Why okship?
- **One engine, three surfaces**: CLI (`--json` / `--ndjson`), local stdio & remote Streamable HTTP MCP, and HTTP API share the exact same Zod v4 protocol envelope.
- **Human gates, zero secrets in chat**: `okship connect` opens a localhost ephemeral form writing directly to your OS keychain (never into AI chat or cloud storage).
- **Fixed exit codes**: `0` OK · `10` input · `20` auth gate · `21` payment gate (reserved) · `22` confirm gate · `23` input gate · `40` mandate exceeded (reserved).
- **Deterministic zero-LLM audit**: 100-point check across security, SEO, AI discoverability (`llms.txt`, AI crawlers, JSON-LD, Markdown negotiation), social cards, compliance, and performance.
- **Production AI SaaS stack in 1 command (`--stack ai-saas`)**: 9 modular blocks (`db`, `auth` w/ Magic Links, `billing` w/ Stripe + Lemon Squeezy + Paddle + Creem, atomic `credits`, streaming `ai`, 3-theme `ui`, `email`, Markdown `blog` w/ RSS & per-post OG cards, and Founder `admin` w/ CSV export). Interactive live demo at [okship.vyrakit.com/demo](https://okship.vyrakit.com/demo).
- **Built for discovery**: Official MCP Registry (`io.github.okship-hq/okship`), [Glama MCP Server](https://glama.ai/mcp/servers/okship-hq/okship), Agent Skills (`npx skills add okship-hq/okship`), A2A agent card, OpenAPI 3.1, and `llms.txt`.

## Try okship on Glama

You can inspect okship on [Glama MCP Directory](https://glama.ai/mcp/servers/okship-hq/okship) (and the hosted remote connector at [glama.ai/mcp/connectors/io.github.okship-hq/okship](https://glama.ai/mcp/connectors/io.github.okship-hq/okship)) before installing anything:

- Browse the server's tools (`audit_url`, `compare_urls`, `generate_launch_files`, `search_docs`, `get_spec`, plus 11 local stdio tools) and check its quality score
- Test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Install
```bash
# 1-line CLI + stdio MCP installer (GitHub Release tarball — no npm account needed)
curl -fsSL https://okship.vyrakit.com/install.sh | sh
okship init my-app --stack ai-saas --theme obsidian --provider stripe --json

# Or install the standalone tarball directly
npm install -g https://github.com/okship-hq/okship/releases/download/v0.4.0/okship-0.4.0.tgz

# Agent Skill (works across Claude Code, Codex, Cursor, Gemini CLI, Antigravity)
npx skills add okship-hq/okship

# Remote read-only MCP (no install at all)
# https://okship.vyrakit.com/mcp  (official MCP Registry: io.github.okship-hq/okship)
```

## Status
**Free Beta (v0.4.0)** — MIT licensed. Billing/mandate schemas and exit codes (`21`, `40`, `41`) are reserved for post-beta Pro tiers.

## Development
```bash
npm install
npm run build
npm run generate
npm run test
```

## Security
See [SECURITY.md](./SECURITY.md).

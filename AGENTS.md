# AGENTS.md — Contributing to `okship`

> Read this first when working in the `okship` repository.

## Architecture
- `packages/protocol`: Single source of truth (Zod v4 schemas, JSON envelope, exit codes, error registry, Gate/Mandate/Entitlement/State schemas, JSON Schema + OpenAPI generators).
- `packages/core`: Deterministic engine (steps, state machine, idempotency, keychain store, local gate server, cloud gate client, GitHub/Vercel/DNS/IndexNow providers, zero-LLM audit engine, scaffolding).
- `packages/mcp`: stdio MCP server (tools with annotations, resources, prompts) + remote read-only MCP factory (`audit_url`, `search_docs`, `get_spec`).
- `packages/cli`: Published npm package `okship` (`bin: okship`). Thin wrapper over `core` and `mcp`.
- `apps/web`: `okship.vyrakit.com` Next.js App Router app (Human/Agent dual-mode landing, interactive gate simulator, `/docs`, `/audit`, `/pricing`, `/device`, `/approve/[id]`, `/console`, `/errors/[code]`, `/api/v1/*`, `/mcp`, machine endpoints).
- `templates/next-saas`: Starter template scaffolded by `okship init`.
- `skills/okship`: Agent Skills standard package (`SKILL.md` + `references/`).
- `e2e/`: Contract snapshots, MSW sandbox E2E, MCP SDK tests, machine endpoint validators, real-agent eval harness.

## Non-Negotiable Rules
1. **Single source of truth**: Never duplicate envelope, exit code, or error code definitions outside `packages/protocol`. Regenerate `SPEC.md` sections, OpenAPI, and JSON Schemas from `protocol`.
2. **stdout purity**: In JSON/NDJSON mode, stdout emits **only** valid JSON (or newline-delimited JSON). All diagnostics go to stderr.
3. **Never leak secrets**: Never print tokens, capability keys, or session secrets to stdout, stderr, logs, or `.okship/state.json`.
4. **Never add auto-approve flags**: `--yes` only bypasses `risk: "low"` confirmations; `auth`, `payment`, `input`, and `risk: "high"` gates always require a human.
5. **No private or personal identity references**: Keep this repository 100% standalone and owned by `okship-hq`.

## Common Commands
- `npm run build` — Build all packages and web app
- `npm run test` — Run unit, contract, sandbox E2E, and MCP tests
- `npm run generate` — Regenerate JSON Schemas, OpenAPI spec, and `SPEC.md` reference tables
- `npm run typecheck` — Typecheck all workspaces

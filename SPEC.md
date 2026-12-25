# okship Protocol Specification (v1)

> Generated from `packages/protocol`. Do not edit tables manually — run `npm run generate`.

## 1. Design Principles

1. **One engine, three surfaces**: CLI (`--json`), MCP (`structuredContent`), and HTTP (`/api/v1/*`) share the exact same envelope schema.
2. **stdout purity**: In JSON or NDJSON mode, stdout emits only valid JSON; human diagnostics go to stderr.
3. **Auto-JSON for agents**: Non-TTY stdout, `CI=1`, or `OKSHIP_JSON=1` automatically switches CLI output to JSON.
4. **Human gates**: Auth, payments, high-risk confirmations, and missing decisions always pause and emit a structured `gate` object.
5. **Zero secrets in AI context**: Third-party tokens are captured via localhost ephemeral forms or Device Flow and stored in the OS keychain.

## 2. Response Envelope (`okship: "1"`)

```json
{
  "okship": "1",
  "status": "ok | needs_human | failed | in_progress",
  "command": "deploy",
  "run_id": "run_0123456789abcdef",
  "data": {},
  "gate": null,
  "next": [{ "cmd": "okship audit --json", "why": "Verify launch readiness", "auto": true }],
  "warnings": [],
  "error": null,
  "meta": { "duration_ms": 123, "cli_version": "0.1.0", "dry_run": false }
}
```

JSON Schemas are published at `https://okship.vyrakit.com/schema/v1/<name>.json` (`envelope`, `gate`, `mandate`, `entitlement`, `state`, `audit`).

## 3. Exit Codes

| Code | Name | Description | Standard Agent Action |
| :-: | :--- | :--- | :--- |
| `0` | `OK` | Command succeeded. | Continue with commands listed in next[] where auto=true. |
| `1` | `INTERNAL` | Unexpected internal error. | Run okship explain <code> and report details without exposing secrets. |
| `10` | `INVALID_INPUT` | Invalid arguments, flags, or configuration. | Read error.fix, correct the input, and retry. |
| `11` | `NOT_INITIALIZED` | Current directory is not an okship project (.okship/state.json missing). | Run okship init <slug> --json first. |
| `12` | `PRECONDITION_FAILED` | Required environment or dependency check failed. | Run okship doctor --json to inspect and fix missing prerequisites. |
| `20` | `NEEDS_HUMAN_AUTH` | Authentication or token capture requires a human browser action. | STOP and show gate.url to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm they opened/completed it. Never ask for secrets in chat. |
| `21` | `NEEDS_HUMAN_PAYMENT` | Payment or checkout approval required (reserved for post-beta). | STOP and show gate.url to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm before polling. |
| `22` | `NEEDS_HUMAN_CONFIRM` | Irreversible or production action requires human confirmation. | STOP and show gate.url and summary to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm before polling. |
| `23` | `NEEDS_HUMAN_INPUT` | Human input required (e.g. brand name, domain choice, DNS manual step). | Present gate.url or prompt the user for the missing decision, then retry. |
| `30` | `PROVIDER_UNAVAILABLE` | External provider temporarily unavailable or rate-limited. | Back off for retry_after_s seconds and retry. |
| `31` | `PROVIDER_REJECTED` | External provider rejected the request. | Read error.provider_message and error.fix, adjust configuration, and retry. |
| `40` | `MANDATE_EXCEEDED` | Action exceeds pre-authorized spending mandate (reserved for post-beta). | Ask the human to raise or renew the mandate, or choose a lower-cost option. |
| `41` | `ENTITLEMENT_REQUIRED` | Feature requires a higher plan or entitlement (reserved for post-beta). | Inform the human and link to pricing or waitlist. |

## 4. Commands

| Command | Mutates Remote | Possible Gates | Summary |
| :--- | :-: | :--- | :--- |
| `okship init` | no | input | Scaffold a new audit-ready project (minimal, full saas, or ai-saas stack) with AGENTS.md, SKILL.md, llms.txt, legal stubs, and .okship/state.json. |
| `okship add` | no | input | Add modular SaaS capabilities (ui, db, auth, billing, email, blog, credits, ai, admin) idempotently to the current project. Free during beta. |
| `okship doctor` | no | — | Check Node/git versions, workspace hygiene, credential presence (never values), provider reachability, and live health. |
| `okship plan` | no | — | Preview every step, external resource mutation, required human gates, and estimated cost ($0 in beta). |
| `okship connect` | no | auth | Connect github, vercel, cloudflare, stripe, or neon via localhost ephemeral gate form. Stores secrets in OS keychain. |
| `okship deploy` | yes | auth, confirm | Idempotently create/reuse GitHub repo and Vercel project, sync env vars, deploy, and verify HTTPS + /api/health. |
| `okship domain add` | yes | auth, confirm, input | Attach a custom domain to Vercel and auto-configure DNS when possible, otherwise return exact A/CNAME instructions. |
| `okship audit` | no | — | Run deterministic zero-LLM checks across security, SEO, AI discoverability, social cards, compliance, and performance. |
| `okship launch` | yes | confirm | Submit sitemap URLs to IndexNow and generate launch copy pack for X, Show HN, Reddit, and MCP/Skills directories. |
| `okship gates` | no | — | List all local and cloud gates recorded for this project. |
| `okship wait` | no | auth, confirm, input | Block until a human resolves the specified gate (SSE/poll). |
| `okship resume` | yes | auth, confirm | Resume the interrupted command stored in .okship/state.json after gate approval. |
| `okship status` | no | — | Return current project state, resources, pending gates, and plan entitlement. |
| `okship schema` | no | — | Self-describe commands, JSON Schemas, exit codes, and error registry. |
| `okship explain` | no | — | Explain an error code or exit code with concrete fix instructions. |
| `okship login` | yes | auth | Optional RFC 8628 device sign-in to okship.vyrakit.com for phone approvals and receipt logs. |
| `okship db setup` | yes | auth | Provision a Neon Postgres project via API and write DATABASE_URL into .env.local without printing the connection string. |
| `okship billing setup` | yes | auth | Create a Stripe Product + Price + Webhook endpoint via API and write STRIPE_* keys into .env.local without leaking secrets. |
| `okship billing simulate` | no | — | Sign and POST a realistic HMAC-SHA256 webhook event (Stripe, Lemon Squeezy, Paddle, or Creem) to test your local or staging webhook route. |
| `okship billing` | no | — | Return current plan, features, and limits (always free during beta). |
| `okship mcp` | no | — | Run okship as a stdio Model Context Protocol (MCP) server. |

## 5. Error Registry

| Error Code | Exit | Retryable | Title | Fix |
| :--- | :-: | :-: | :--- | :--- |
| `E_INPUT_INVALID_SLUG` | `10` | no | Invalid project slug | Use lowercase letters, numbers, and hyphens only (2-48 chars, must start and end with alphanumeric). |
| `E_INPUT_INVALID_URL` | `10` | no | Invalid URL | Provide a valid public http:// or https:// URL. |
| `E_INPUT_INVALID_DOMAIN` | `10` | no | Invalid domain name | Pass a bare hostname such as app.example.com without protocol or path. |
| `E_INPUT_UNKNOWN_PROVIDER` | `10` | no | Unsupported provider | Supported providers in v1 are: github, vercel, cloudflare. |
| `E_INPUT_UNKNOWN_ERROR` | `10` | no | Unknown error code | Run okship schema --json or visit https://okship.vyrakit.com/docs/errors to list valid error codes. |
| `E_PROJECT_NOT_INITIALIZED` | `11` | no | Project not initialized | Run okship init <slug> --json in an empty directory or target project root. |
| `E_PROJECT_ALREADY_EXISTS` | `10` | no | Target directory already initialized | Run okship status --json to inspect the existing project, or pick a different slug/directory. |
| `E_PRECONDITION_FAILED` | `12` | no | Precondition check failed | Run okship doctor --json and resolve every check marked pass=false. |
| `E_VERCEL_TOKEN_MISSING` | `20` | yes | Vercel credentials not connected | Run okship connect vercel --json so the human can authorize Vercel via the localhost gate form. |
| `E_GITHUB_TOKEN_MISSING` | `20` | yes | GitHub credentials not connected | Run okship connect github --json so the human can authorize GitHub via Device Flow or the localhost gate form. |
| `E_CLOUDFLARE_TOKEN_MISSING` | `20` | yes | Cloudflare credentials not connected | Run okship connect cloudflare --json so the human can enter a DNS-scoped API token in the localhost gate form. |
| `E_GATE_NOT_FOUND` | `10` | no | Gate not found | Run okship gates --json to list active gates and their IDs. |
| `E_GATE_DENIED` | `22` | no | Gate denied by human | Respect the denial. Explain the impact and ask the user how they would like to proceed. |
| `E_GATE_EXPIRED` | `20` | yes | Gate timed out or expired | Re-run the original command to open a fresh approval gate and share the new URL with the user. |
| `E_PROVIDER_UNAVAILABLE` | `30` | yes | Provider temporarily unavailable | Wait retry_after_s seconds and retry the command. Commands are idempotent. |
| `E_PROVIDER_REJECTED` | `31` | no | Provider rejected the request | Inspect error.provider_message, fix the configuration or token scope, and retry. |
| `E_DNS_NOT_PROPAGATED` | `23` | yes | DNS records not propagated yet | Ensure the instructed A/CNAME records exist at your DNS provider, wait a few minutes, and retry domain add. |
| `E_AUDIT_SSRF_BLOCKED` | `10` | no | URL blocked by SSRF guard | Only public internet hostnames are allowed. Private, loopback, link-local, and metadata IPs are rejected. |
| `E_AUDIT_FETCH_FAILED` | `30` | yes | Audit target unreachable | Confirm the site is live and reachable over HTTPS, then retry okship audit. |
| `E_AUDIT_FAILED` | `12` | no | Audit score below threshold | Fix each failed check using its fix field in data.checks and re-run okship audit --json. |
| `E_CLOUD_NOT_LOGGED_IN` | `20` | yes | Not signed in to okship cloud | Run okship login --json for optional phone approvals and receipts, or continue using local gates. |
| `E_INTERNAL_ERROR` | `1` | no | Unexpected internal error | Re-run with --verbose to inspect stderr diagnostics or open an issue at https://github.com/okship-hq/okship/issues. |

## 6. Reserved Billing & Mandate Protocol

v1 is free during beta (`plan: "free"`). Exit codes `21` (`NEEDS_HUMAN_PAYMENT`), `40` (`MANDATE_EXCEEDED`), and `41` (`ENTITLEMENT_REQUIRED`), plus `mandate.json` and `entitlement.json`, are pre-defined so agents stay compatible when paid tiers launch.

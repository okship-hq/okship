# okship v0.2.0 — Launch Pack (Free Beta)

> All facts below were live-verified on 2026-12-25:
> - Website: `https://okship.vyrakit.com` (self-audit: **100/100 Grade A**, 23/23 checks; Upstash Redis persistence)
> - Live comparison: `https://okship.vyrakit.com/vs/shipfast` (`shipfa.st` scored **77/100 Grade C**, 18/23 checks)
> - Official MCP Registry: **`io.github.okship-hq/okship`** (`v0.1.0`, `active`)
> - Remote read-only MCP: `https://okship.vyrakit.com/mcp`
> - Agent Skill: `npx skills add okship-hq/okship`
> - 1-line CLI + stdio MCP installer: `curl -fsSL https://okship.vyrakit.com/install.sh | sh`
> - GitHub Release tarball: `https://github.com/okship-hq/okship/releases/download/v0.2.0/okship-0.2.0.tgz`
> - GitHub repo: `https://github.com/okship-hq/okship` (MIT)

---

## 1. X / Twitter Launch Post (Single Tweet, <= 280 chars)

```text
Just launched okship — an agent-native SaaS launch control plane (MIT, free beta).

AI runs init → add ui/db/auth/billing → deploy → audit.
You only click approve (tokens never enter chat).

Live audit: okship 100/100 (A) vs shipfa.st 77/100 (C).

https://okship.vyrakit.com
```

### Optional Reply Tweet (Install + MCP)
```text
Try it right now (no npm account or signup required):

• CLI + stdio MCP: curl -fsSL https://okship.vyrakit.com/install.sh | sh
• Agent Skill: npx skills add okship-hq/okship
• Remote MCP: https://okship.vyrakit.com/mcp (io.github.okship-hq/okship)
• Repo: https://github.com/okship-hq/okship
```

---

## 2. Hacker News — Show HN

**Title:**
```text
Show HN: Okship – Agent-native SaaS launch CLI and MCP with human approval gates
```

**URL:** `https://okship.vyrakit.com`

**First Comment (Author context):**
```text
Hi HN — I built okship because AI coding agents are good at writing app code, but launching still breaks down on two things: (1) agents asking you to paste API tokens into chat, and (2) static boilerplates built for humans reading docs.

okship is a MIT-licensed control plane where CLI (--json/--ndjson), local stdio MCP, and remote read-only Streamable HTTP MCP all share one Zod v4 envelope and fixed exit codes:
- 0 OK
- 20 NEEDS_HUMAN_AUTH (ephemeral 127.0.0.1 form with capability key + CSRF, writes straight to OS keychain — never enters chat or cloud)
- 22 NEEDS_HUMAN_CONFIRM (first production deploy, etc.)
- 21/40/41 reserved for future billing/mandates (everything is free during beta)

It also ships a deterministic zero-LLM 100-point audit (security headers, SEO, llms.txt, AI crawler rules, JSON-LD, Accept: text/markdown negotiation, legal pages for MoR review, performance) with SSRF protection.

Running it live via our own remote MCP (https://okship.vyrakit.com/mcp):
- okship.vyrakit.com: 100/100 (Grade A, 23/23)
- shipfa.st: 77/100 (Grade C, 18/23 — missing security headers, /llms.txt, markdown negotiation, /refund, HTML 209.7 KB)

It's live on the official MCP Registry as `io.github.okship-hq/okship` and installable via:
- `curl -fsSL https://okship.vyrakit.com/install.sh | sh` (standalone GitHub Release tarball)
- `npx skills add okship-hq/okship`

okship also generates modular SaaS backend blocks (`okship add db|auth|billing|ui|email|blog`): Better Auth canonical 4-table Drizzle Postgres schema (email/password + OAuth + sign-out), Stripe/Paddle/Creem checkout + HMAC-SHA256 webhook verification with idempotent Postgres subscription/order sync + Billing Portal + `getUserEntitlement()`, and lead capture (`/api/leads`).

Honest caveats: v0.2.0 beta; hosted audits/badges/waitlist persist in Upstash Redis, while the optional cloud `/console` OAuth login isn't enabled yet (local `127.0.0.1` approval gates work out of the box), and CLI distribution currently uses GitHub Release tarballs via `install.sh` pending npm publishing. Would love feedback on the gate protocol, exit codes, and generated SaaS backend loop.
```

---

## 3. Reddit (`r/mcp` / `r/ClaudeAI`)

> Note: Keep accounts warmed up; post technical substance first.

**Title:**
```text
I built an open-source MCP server + CLI for shipping SaaS apps with human approval gates (on the official MCP Registry)
```

**Body:**
```text
Sharing okship (`io.github.okship-hq/okship`), a free MIT-licensed launch control plane for AI coding agents (Claude Code, Codex, Cursor, Gemini CLI, Antigravity).

Main problem it solves: letting agents scaffold, add modules (`ui`, `db`, `auth`, `billing`, `email`, `blog`), deploy, and run launch audits — without ever pasting Vercel/GitHub/Cloudflare tokens into chat.

- Remote read-only MCP (no install): `https://okship.vyrakit.com/mcp` (`audit_url`, `search_docs`, `get_spec`)
- Local stdio MCP + CLI: `curl -fsSL https://okship.vyrakit.com/install.sh | sh` then `okship mcp`
- Agent Skill: `npx skills add okship-hq/okship`
- Source: https://github.com/okship-hq/okship

Live benchmark via `audit_url`: okship scores 100/100 (A), vercel.com 91/100 (A), shipfa.st 77/100 (C). Happy to answer questions or take PRs!
```

---

## 4. MCP Directories (Submit Now)

Use these exact values on **Smithery** (`smithery.ai/new`), **Glama** (`glama.ai/mcp/servers`), **PulseMCP** (`pulsemcp.com/submit`), and **mcp.so**:

| Field | Value |
| :--- | :--- |
| Name | `okship` |
| Registry ID | `io.github.okship-hq/okship` |
| Repository | `https://github.com/okship-hq/okship` |
| Homepage | `https://okship.vyrakit.com` |
| Remote Endpoint (Streamable HTTP) | `https://okship.vyrakit.com/mcp` |
| Auth | None required for read-only tools |
| Short Description | `Agent-native SaaS launch audit & human-gate control plane for AI coding agents.` |
| Tools | `audit_url`, `search_docs`, `get_spec` (remote); 11 tools incl. `okship_init`, `okship_add`, `okship_deploy`, `okship_audit` (local stdio) |
| License | MIT |

---

## 5. 即刻 / 掘金（中文社区短帖）

```text
做了个给 AI Coding Agent 用的开源上线控制面 okship（MIT，Beta 全免费），刚上架官方 MCP Registry（io.github.okship-hq/okship）。

和传统 ShipFast 模板不一样：
- 面向 Claude Code / Codex / Cursor / Antigravity：CLI (--json/--ndjson) + 本地/远程 MCP + SKILL.md
- 零密钥进对话：connect 走本机 127.0.0.1 临时表单直写系统钥匙串
- 固定退出码：20 要登录授权、22 要生产确认，人点批准 AI 自动继续
- 模块化装配：okship add ui|db|auth|billing|email|blog
- 确定性 100 分审计（含 llms.txt、AI 爬虫、Markdown 协商、合规页）

刚用线上远程 MCP 实测对比：
- okship.vyrakit.com：100/100 (A)
- shipfa.st：77/100 (C)（缺安全头、llms.txt、Markdown 协商、/refund）

在线免费审计：https://okship.vyrakit.com/audit
GitHub：https://github.com/okship-hq/okship
一行安装：curl -fsSL https://okship.vyrakit.com/install.sh | sh
```

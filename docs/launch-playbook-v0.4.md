# okship v0.4.0 — Data-Backed Multi-Channel Launch Playbook

All metrics below are verified live from Vercel US (`iad1`) on **2026-12-25** using okship's deterministic zero-LLM audit engine (`https://okship.vyrakit.com/mcp`).
- **Live interactive leaderboard**: https://okship.vyrakit.com/leaderboard
- **Real dogfooded production app (generated in 1 command, zero manual edits, 100/100 audit, real signup + OpenRouter streaming)**: https://okship-showcase.vercel.app (code: https://github.com/okship-hq/showcase)
- **Interactive 9-module browser playground**: https://okship.vyrakit.com/demo
- **10-minute zero-footgun deploy guide**: https://okship.vyrakit.com/docs/deploy

---

## Verified Key Findings (Reuse Across Every Channel)
- **30 sites audited** (29 famous external SaaS boilerplates, AI dev tools & dev infra + `okship`), WAF-403 challenged origins excluded for fairness.
- **Average score across 29 external sites**: **81.6 / 100** — only **6/29 (21%)** hit Grade A: **Clerk (93), OpenRouter (93), Supabase (93), Vercel (93), Cursor (93), Linear (92)**.
- **25/25 Perfect AI Discovery** (`/llms.txt` + AI bots allowed + JSON-LD + `Accept: text/markdown`): **Vercel, Supabase, Clerk, OpenRouter, Cal.com, Windsurf, Neon, Resend** (plus okship).
- **Competing SaaS Boilerplates (9 tested)**: **0 out of 9 scored Grade A** (average **73.9/100**): Makerkit (84 B), Open SaaS (81 B), ShipAny (78 C), ShipFast (77 C), supastarter (76 C), Next.js Templates (76 C), Shipped.club (69 C), Saas UI (64 D), Create T3 App (60 D).
- **38% (11/29)** have no `/llms.txt` — including **OpenAI (72)**, **Anthropic (81)**, **Bolt.new (82)**, **v0 (86)**, **ShipFast (77)**, **Lemon Squeezy (73)**, and **Paddle (69)**.
- **62% (18/29)** fail `Accept: text/markdown` negotiation (8 out of 9 competing boilerplates).
- **76% (22/29)** lack a `/refund` route (a top reason indie SaaS founders fail Stripe/Paddle/Lemon Squeezy compliance reviews).

---

## 1. X / Twitter — 5-Tweet Viral Thread (Ready to Post)

### Tweet 1 (Hook)
I ran an open-source MCP audit against 30 famous SaaS boilerplates, AI tools & dev infra sites (Vercel, Cursor, OpenAI, Stripe, ShipFast, Makerkit).

Wildest results:
• 0 of 9 competing SaaS boilerplates scored Grade A (avg 73.9)
• 38% have no /llms.txt — incl. OpenAI & Anthropic
• 62% fail Accept: text/markdown

Full live index 🧵👇

### Tweet 2 (Who Gets 25/25 on AI Discovery)
The top dev-infra teams already shifted to AI-native web standards:

Vercel (93), Supabase (93), Clerk (93), OpenRouter (93), Windsurf (89), Cal.com (89), Neon (85) & Resend (85) ALL score 25/25 on AI Discovery:
✓ /llms.txt
✓ GPTBot/ClaudeBot/PerplexityBot allowed
✓ JSON-LD
✓ Accept: text/markdown

### Tweet 3 (SaaS Boilerplates Are Stuck in 2024)
Meanwhile, paid & open-source SaaS boilerplates lag behind:
• Makerkit: 84 (B)
• Open SaaS: 81 (B)
• ShipAny: 78 (C)
• ShipFast ($299): 77 (C) — missing /llms.txt, /refund & security headers
• supastarter: 76 (C)
• Shipped.club: 69 (C)

8 of 9 fail Markdown negotiation. 5 of 9 have no /llms.txt.

### Tweet 4 (Benchmark Your Own Site + Interactive 9-Module Free Alternative)
You can benchmark your own SaaS against all 30 sites free (no sign-up, instant AI fix prompt):
https://okship.vyrakit.com/leaderboard

Or test our MIT open-source 9-module AI SaaS stack right in your browser (3 themes, Stripe/Lemon Squeezy/Paddle/Creem webhooks, atomic AI credits, Founder Admin):
https://okship.vyrakit.com/demo

### Tweet 5 (1-Command CTA)
Generate the entire 9-module AI SaaS (Better Auth + Magic Links, Drizzle Postgres, 4 billing providers, atomic AI credits, streaming AI, Markdown blog+RSS+OG, Admin, 100/100 audit) in 1 command — zero install:

`npx okship-hq/cli init my-saas --stack ai-saas --json`
(or `brew install okship-hq/tap/okship`)

MIT open source: https://github.com/okship-hq/okship

---

## 2. Reddit Posts (4 Tailored, Community-Native Drafts)

### 2A. `r/SideProject`
**Title**: I audited 30 famous SaaS boilerplates & AI tools for ChatGPT/Claude discoverability — 0 of 9 boilerplates got Grade A, so I open-sourced a free 1-command alternative

**Body**:
Hey r/SideProject — I kept seeing indie makers pay $199–$299 for static SaaS boilerplates and still spend days fighting webhook signatures, missing `/refund` pages during Paddle/Stripe onboarding, and zero AI search visibility.

So I ran a deterministic 100-point HTTP audit (zero LLM guesswork, 23 checks across security, SEO, AI discovery, compliance, and perf) against 30 well-known dev sites from a US server via our open-source MCP tool.

**Surprising findings:**
- **Dev infra leaders already adopted AI discovery**: Vercel (93), Supabase (93), Clerk (93), OpenRouter (93), Neon (85), and Resend (85) all pass 25/25 on AI Discovery (`/llms.txt`, AI crawlers, JSON-LD, AND `Accept: text/markdown` content negotiation).
- **0 out of 9 competing SaaS boilerplates earned Grade A** (average 73.9/100): Makerkit (84), Open SaaS (81), ShipAny (78), ShipFast (77), supastarter (76), Shipped.club (69).
- **Even OpenAI (72) and Anthropic (81)** don't serve `/llms.txt` on their root domains yet.
- **76%** of tested sites are missing a `/refund` route (a super common reason indie founders get rejected by payment processors).

I published the full interactive leaderboard where you can inspect every failing check, click "Re-audit Live", or benchmark your own side project against all 30 sites (no signup):
https://okship.vyrakit.com/leaderboard

And because I wanted an actually modern MIT-licensed alternative built for AI coding agents (Claude Code, Cursor, Codex), I just shipped **okship v0.4.0** — one command (`okship init my-app --stack ai-saas`) wires 9 modules (Better Auth w/ Magic Links + OAuth, Drizzle+Neon, Stripe/Lemon Squeezy/Paddle/Creem + local HMAC simulator, atomic Postgres AI credits ledger, streaming OpenRouter/OpenAI route w/ 402 paywall, Markdown blog + RSS + dynamic OG images, Founder `/admin` w/ CSV leads export, 3 themes).

Live browser playground (try switching themes/billing providers & firing simulated webhooks): https://okship.vyrakit.com/demo
GitHub (MIT): https://github.com/okship-hq/okship

Would love brutally honest feedback — especially if you run your own site on `/leaderboard` and find any check that feels unfair or noisy!

---

### 2B. `r/nextjs`
**Title**: Open-sourced an MIT Next.js 16 + Better Auth + Drizzle + 4-provider billing + atomic AI credits CLI (plus a 30-site Next.js/SaaS audit benchmark)

**Body**:
If you're spinning up Next.js 16 App Router SaaS apps in 2026 and tired of either paying $249 for static templates or re-wiring auth/webhooks every weekend, I open-sourced **okship v0.4.0** (MIT).

Instead of cloning a bloated repo and deleting half of it, you either compose modules (`okship add db|auth|billing|credits|ai|ui|email|blog|admin`) or run a 1-command preset:

```bash
npx okship-hq/cli init my-saas --stack ai-saas --theme terminal --provider lemonsqueezy --json
# or via Homebrew: brew install okship-hq/tap/okship
```

What it generates (all compiling cleanly on Next.js 16 Turbopack):
- **DB**: Drizzle + Neon Postgres schema (Better Auth 4 tables + `subscriptions`, `orders`, `webhook_events` idempotency, `leads`, `credit_balances`, `credit_transactions`)
- **Auth**: Better Auth with Email/Password, `magicLink` plugin (Resend in prod, console log in dev), GitHub/Google OAuth, `AccountMenu`
- **Billing**: Stripe, Lemon Squeezy, Paddle, or Creem — recurring subscriptions + one-time `mode: 'payment'` lifetime/credit packs, HMAC-SHA256 webhook verification, Billing Portal, plus `okship billing simulate` for local signed webhook testing
- **AI Credits & Streaming**: Atomic SQL decrement (`WHERE balance >= amount` to avoid double-spend races) + `/api/ai/generate` SSE streaming (OpenRouter/OpenAI + zero-key dev mock) returning `402` when depleted
- **Blog + SEO**: Markdown frontmatter in `content/posts/*.md`, `/blog/rss.xml`, dynamic per-post PNG `opengraph-image.tsx`, `Article` JSON-LD, centralized `src/config.ts` & `src/lib/seo.ts`
- **Founder Admin**: Protected `/admin` KPIs, orders/leads tables, `/api/admin/overview?format=csv` export, bonus credit grants

Interactive live preview (switch Obsidian / Alabaster / Terminal themes & simulate webhooks): https://okship.vyrakit.com/demo
30-site audit benchmark (Vercel, Supabase, Clerk, Cursor, ShipFast, Makerkit, etc.): https://okship.vyrakit.com/leaderboard
Repo: https://github.com/okship-hq/okship

Happy to answer architecture questions — especially around Better Auth Drizzle integration and Next.js 16 `proxy.ts` Markdown content negotiation.

---

### 2C. `r/ClaudeAI`
**Title**: Built an agent-native CLI + MCP server so Claude Code can scaffold, test HMAC webhooks, deploy & audit a full AI SaaS without you ever pasting an API key into chat

**Body**:
One thing that annoyed me using Claude Code to launch SaaS projects: either Claude keeps asking me to paste `VERCEL_TOKEN` / `STRIPE_SECRET_KEY` into chat, or it generates half-wired auth/billing code that fails at runtime.

I built **okship** (MIT open source) specifically around an agent-native protocol + MCP server (`io.github.okship-hq/okship`):

1. **Zero secrets in chat**: When an agent hits `okship connect vercel|stripe|neon|github`, it returns a fixed exit code (`20 NEEDS_HUMAN_AUTH`) and a `127.0.0.1` ephemeral gate URL. You paste the token straight into localhost → OS keychain. Claude never sees it.
2. **1-command full AI SaaS stack**: `okship init my-app --stack ai-saas --json` wires 9 modules (Better Auth + Magic Links, Drizzle Postgres, 4 billing providers, atomic AI credits ledger, streaming AI endpoint, Markdown blog + RSS + OG cards, Founder `/admin`).
3. **Zero-install Remote MCP (`https://okship.vyrakit.com/mcp`)**: Connect Claude directly to `audit_url`, `compare_urls`, and `generate_launch_files` to check any site's security, SEO, `/llms.txt`, `Accept: text/markdown`, and compliance — and return a ready-to-run fix prompt.

As a test, I ran our remote MCP server against 30 famous sites (Vercel, Supabase, Cursor, Anthropic, OpenAI, ShipFast, Makerkit). Full live leaderboard + benchmark-your-own-site tool: https://okship.vyrakit.com/leaderboard
Browser playground: https://okship.vyrakit.com/demo
Repo & `SKILL.md`: https://github.com/okship-hq/okship

---

### 2D. `r/indiehackers`
**Title**: Why 76% of famous dev/SaaS sites fail basic MoR compliance & AI search checks (30-site benchmark + free MIT ShipFast alternative)

**Body**:
Quick data share for indie hackers preparing for Stripe / Lemon Squeezy / Paddle onboarding and AI search traffic:

I ran an automated 100-point audit across 30 major dev & SaaS sites (Vercel, Supabase, Stripe, Cursor, ShipFast, Makerkit, supastarter, OpenRouter, etc.):
- **76%** of tested sites are missing a dedicated `/refund` policy route
- **38%** are missing `/llms.txt`
- **62%** fail `Accept: text/markdown` negotiation (while Vercel, Supabase, Clerk, OpenRouter, Cal.com, Neon & Resend all score 25/25 on AI Discovery)
- **0 of 9** competing SaaS boilerplates scored Grade A (average 73.9/100)

You can inspect all 30 reports or test your own landing page free here: https://okship.vyrakit.com/leaderboard

If you're starting a new SaaS and don't want to spend $199–$299 on a static boilerplate, I also open-sourced **okship v0.4.0** (MIT) — 1 command scaffolds auth (Magic Links + OAuth), 4 billing providers (Stripe, Lemon Squeezy, Paddle, Creem), atomic AI credits, streaming AI, Markdown blog + RSS, and Founder Admin: https://okship.vyrakit.com/demo

---

## 3. 中文渠道文案（掘金 / 知乎 / 即刻 / 小红书）

### 3A. 掘金 & 知乎长文标题与正文
**标题**：我用开源 MCP 实测了 30 个顶流 SaaS 和 AI 工具官网：9 个竞品脚手架 0 个拿 A，顺手开源了一个免费平替 \$299 ShipFast 的一键 AI SaaS 脚手架

**正文**：
最近在做独立开发 SaaS 时发现一个很有意思的现象：大家都在卷 Next.js 模板（像 ShipFast 卖到 \$199–\$299），但很多人买回来后，依然要自己手搓 AI 积分防并发双花、手调支付 Webhook 验签、被 Paddle/Stripe 因为缺 `/refund` 拒审，而且根本没做 **AI 搜索可见度（GEO / `llms.txt` / `Accept: text/markdown`）**。

于是我用开源的零 LLM 确定性审计引擎（`https://okship.vyrakit.com/mcp`，直接从美国机房跑 23 项实时 HTTP 检查，排除 WAF 403 站点），把 **30 个全球顶流 SaaS 模板、AI 编程工具和开发基础设施官网** 全部跑了一遍，几个反常识的实测结果分享出来：

1. **顶级基础设施厂已经全面适配 AI 搜索协议**：**Vercel (93)、Supabase (93)、Clerk (93)、OpenRouter (93)、Windsurf (89)、Cal.com (89)、Neon (85)、Resend (85)** 在 AI 可发现性项全部拿到 **25/25 满分**——它们不仅配齐了 `/llms.txt` 和 AI 爬虫放行，还实现了 `Accept: text/markdown` 内容协商（AI Agent 访问首页直接吐干净的 Markdown）。
2. **9 个主流 SaaS 脚手架竞品，0 个拿到 A 级（均分 73.9）**：
   - Makerkit：84 (B)
   - Open SaaS：81 (B)
   - ShipAny：78 (C)
   - ShipFast（\$299）：77 (C) —— 缺 `/llms.txt`、不支持 Markdown 协商、缺 `/refund`、缺安全响应头
   - supastarter：76 (C)
   - Shipped.club：69 (C)
   - 9 个竞品里 8 个不支持 Markdown 协商，5 个连 `/llms.txt` 都没有。
3. **连 OpenAI (72) 和 Anthropic (81) 主域目前都没有 `/llms.txt`**；30 个站里 76% 缺独立的 `/refund` 退款政策页。

我把全部 30 个站的实时榜单上线了，支持点开看每一条失分证据、一键实时重测，也可以直接输入你自己的网站看排第几（免费免登录，还自动生成丢给 Claude Code / Cursor 的修复 Prompt）：
👉 **公开天梯榜**：https://okship.vyrakit.com/leaderboard

顺手，我也把这套 **MIT 免费开源、专为 Claude Code / Cursor / Codex 设计的 AI-Native SaaS 启动器 `okship v0.4.0`** 开源发布了。对比静态模板，它的核心差异：
- **1 条命令生成 9 模块 AI SaaS 全栈（68 文件 / 26 路由直接过 `next build`）**：
  `okship init my-saas --stack ai-saas --theme terminal --provider lemonsqueezy --json`
- **认证**：Better Auth + Drizzle Postgres（密码 + Magic Link 无密码登录 + GitHub/Google OAuth + 头像菜单）
- **4 家全球支付 + 本地验签模拟**：Stripe / Lemon Squeezy / Paddle / Creem，支持订阅 + 一次性买断（Lifetime Pass），自带 `okship billing simulate` 本地打 HMAC-SHA256 签名请求
- **AI 商业化闭环**：原子 SQL 积分账本（`balance >= amount` 杜绝并发双花）+ `/api/ai/generate` 流式输出（支持 OpenRouter/OpenAI，余额不足自动 `HTTP 402`）
- **增长与后台**：Markdown 博客 + RSS 2.0 + 动态 PNG 文章 OG 图 + `/admin` 创始人数据看板与 Leads CSV 导出
- **3 套主题 + 零密钥进聊天**：Obsidian / Alabaster / Terminal；需要 API Key 时走 `127.0.0.1` 本地确认门直写系统钥匙串，绝不把 Token 发给大模型。

不用安装，直接在浏览器就能切换 3 套主题、测试 4 家支付 Webhook 验签和流式 AI 扣积分：
👉 **在线交互沙盒**：https://okship.vyrakit.com/demo
👉 **GitHub（MIT 开源）**：https://github.com/okship-hq/okship

欢迎拿你自己的网站去 `/leaderboard` 跑一下，看看能超过多少大厂！

---

### 3B. 即刻 / 小红书短图文（高互动版）
**标题**：免费开源平替 \$299 ShipFast！实测 30 个顶级 SaaS 官网，结果太意外了🤯

**正文**：
花钱买模板之前先看这组实测数据👇
我用开源 MCP 审计工具从美国节点测了 30 个顶流 SaaS 和 AI 工具官网的「AI 搜索可见度 + 上线合规分」：
✅ 拿满 25/25 AI 可发现性分的：Vercel、Supabase、Clerk、OpenRouter、Resend、Neon（全都上了 `llms.txt` + `Accept: text/markdown`）
⚠️ 9 个知名 SaaS 脚手架竞品：**0 个拿到 A 级**！卖 \$299 的 ShipFast 只拿了 77 分（缺 `llms.txt`、缺 `/refund`、缺安全头）
🤯 甚至 OpenAI (72) 和 Anthropic (81) 主域都没配 `llms.txt`

所以我直接做了两件免费开源的东西：
1️⃣ **30 站公开天梯榜**（输入你的网站 3 秒出排名 + 一键复制 AI 修复 Prompt）：`okship.vyrakit.com/leaderboard`
2️⃣ **okship v0.4.0（MIT 开源）**：1 条命令帮 Claude Code / Cursor 直接生成 9 模块 AI SaaS（Magic Link 登录 + 4 家支付商 + 原子防双花 AI 积分 + 流式 AI + Markdown 博客/RSS/OG 图 + 创始人 `/admin` 后台）

浏览器打开 `okship.vyrakit.com/demo` 免注册直接玩 3 套主题和 Webhook 模拟，GitHub 搜 `okship-hq/okship` 免费白嫖✨

`#独立开发 #SaaS #AICoding #ClaudeCode #Cursor #开源项目 #Nextjs #出海`

---

## 4. Product Hunt Launch Kit

- **Name**: `okship`
- **Tagline** (58 chars): `MIT open-source AI SaaS launcher & 100-pt AI-SEO auditor`
- **Description** (249 chars): `One command scaffolds a 9-module Next.js 16 AI SaaS (Better Auth + Magic Links, Stripe/Lemon Squeezy/Paddle/Creem, atomic AI credits, streaming AI, Markdown blog+RSS+OG, Founder Admin) with localhost secret gates and a 100-pt AI discoverability audit.`
- **Topics**: `Developer Tools`, `Open Source`, `Artificial Intelligence`, `SaaS`, `Web Development`
- **Website**: `https://okship.vyrakit.com/demo`
- **GitHub**: `https://github.com/okship-hq/okship`

### First Maker Comment
> Hey Product Hunt! 👋
>
> We built **okship** because static $199–$299 SaaS boilerplates were designed for humans copying repos, not for developers building with Claude Code, Cursor, and Codex.
>
> While testing our audit engine across 30 famous dev & SaaS sites (Vercel, Supabase, Cursor, Stripe, OpenAI, ShipFast, Makerkit), we found something wild:
> - Top dev infra sites (Vercel, Supabase, Clerk, OpenRouter) already score **25/25** on AI Discovery (`/llms.txt` + `Accept: text/markdown` + JSON-LD + AI crawlers).
> - **0 out of 9** competing SaaS boilerplates hit Grade A (average 73.9/100).
> - **76%** of tested sites are missing a `/refund` route.
>
> So today we're launching **okship v0.4.0** (MIT open source, free during beta):
> 1. **Live 30-Site Leaderboard** (`okship.vyrakit.com/leaderboard`) — benchmark your own site in 5 seconds and copy a 1-click AI fix prompt.
> 2. **Interactive 9-Module SaaS Playground** (`okship.vyrakit.com/demo`) — test 3 themes, 4 billing providers' HMAC webhooks, atomic AI credits, and Founder Admin right in your browser.
> 3. **1-Command CLI & MCP Server** (`io.github.okship-hq/okship`) — zero secrets ever enter AI chat thanks to `127.0.0.1` ephemeral approval gates.
>
> Drop your SaaS URL in the comments if you want us to run a live audit and share your exact fix list!

### 45-Second Demo Video Storyboard (Record Once, Reuse on X / PH / README)
1. **0:00–0:08**: Open `okship.vyrakit.com/leaderboard` — flash "0/9 competing boilerplates hit Grade A, Vercel/Supabase/Clerk hit 25/25 AI Discovery".
2. **0:08–0:18**: Terminal shot — run `okship init demo --stack ai-saas --theme terminal --provider lemonsqueezy --json` → shows 68 files / 9 modules created in 1 second.
3. **0:18–0:32**: Browser shot on `okship.vyrakit.com/demo` — toggle Obsidian → Alabaster → Terminal theme, click Simulate Lemon Squeezy Checkout → watch signed HMAC webhook verify + AI streaming prompt deduct 1 credit → open Founder Admin KPIs & CSV export.
4. **0:32–0:45**: Run `okship audit --url https://okship.vyrakit.com --json` → shows `100/100 (Grade A)` + end card `MIT Open Source · okship.vyrakit.com`.

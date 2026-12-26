import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  CLI_VERSION,
  COMMAND_SPECS,
  ERROR_CODE_LIST,
  EXIT_CODE_TABLE,
  getErrorDef,
  type Envelope
} from '@okship/protocol';
import {
  buildAuditFixPrompt,
  cmdAdd,
  cmdAudit,
  cmdConnect,
  cmdDeploy,
  cmdDoctor,
  cmdDomainAdd,
  cmdInit,
  cmdLaunch,
  cmdPlan,
  cmdStatus,
  cmdWait,
  generateLaunchFiles,
  readLatestAudit,
  readState,
  runAudit,
  runVisibilityRadar,
  SsrfBlockedError,
  type EngineContext
} from '@okship/core';

function formatToolResult(envelope: Envelope) {
  let summary = `[${envelope.status.toUpperCase()}] okship ${envelope.command}`;
  if (envelope.status === 'needs_human' && envelope.gate) {
    summary += ` — ${envelope.gate.title}\nSTOP: Show Open URL verbatim to the user FIRST and end your turn before calling okship_gate_wait.\nOpen URL: ${envelope.gate.url ?? envelope.gate.cloud_url}\nInstruction: ${envelope.gate.agent_instruction}\nAfter user confirms: ${envelope.gate.wait_cmd}`;
  } else if (envelope.status === 'failed' && envelope.error) {
    summary += ` — ${envelope.error.code}: ${envelope.error.message}\nFix: ${envelope.error.fix}`;
  } else if (envelope.data && typeof envelope.data.summary === 'string') {
    summary += ` — ${envelope.data.summary}`;
  } else if (envelope.data && typeof envelope.data.url === 'string') {
    summary += ` — ${envelope.data.url}`;
  }
  return {
    content: [{ type: 'text' as const, text: summary }],
    structuredContent: envelope as unknown as Record<string, unknown>,
    isError: envelope.status === 'failed'
  };
}

export function createLocalMcpServer(baseCtx?: Partial<EngineContext>): McpServer {
  const server = new McpServer({
    name: 'okship',
    version: CLI_VERSION
  });

  const makeCtx = (cwd?: string, dryRun?: boolean): EngineContext => ({
    ...baseCtx,
    cwd: cwd ?? baseCtx?.cwd ?? process.cwd(),
    dryRun: Boolean(dryRun ?? baseCtx?.dryRun),
    nonInteractive: true
  });

  server.registerTool(
    'okship_init',
    {
      title: 'Initialize okship project',
      description: 'Scaffold a new audit-ready project (optionally with --stack saas or ai-saas) including AGENTS.md, SKILL.md, llms.txt, legal pages, and .okship/state.json.',
      inputSchema: {
        slug: z.string(),
        brand: z.string().optional(),
        domain: z.string().optional(),
        template: z.string().optional(),
        stack: z.enum(['minimal', 'saas', 'ai-saas']).optional(),
        theme: z.enum(['obsidian', 'alabaster', 'terminal']).optional(),
        provider: z.enum(['stripe', 'lemonsqueezy', 'paddle', 'creem']).optional(),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { idempotentHint: true, destructiveHint: false }
    },
    async (args) => {
      const { envelope } = await cmdInit(makeCtx(args.cwd, args.dry_run), {
        slug: args.slug,
        brand: args.brand,
        domain: args.domain,
        template: args.template,
        stack: args.stack,
        theme: args.theme,
        provider: args.provider
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_add',
    {
      title: 'Add modular SaaS capability',
      description: 'Idempotently add ui, db (Neon+Drizzle), auth (Better Auth + Magic Links), billing (Stripe/Lemon Squeezy/Paddle/Creem), email (Resend), blog (Markdown+RSS+OG), credits, ai (streaming), or admin. Free during beta.',
      inputSchema: {
        module: z.enum(['ui', 'db', 'auth', 'billing', 'email', 'blog', 'credits', 'ai', 'admin']),
        provider: z.enum(['stripe', 'lemonsqueezy', 'paddle', 'creem']).optional(),
        theme: z.enum(['obsidian', 'alabaster', 'terminal']).optional(),
        force: z.boolean().optional(),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { idempotentHint: true, destructiveHint: false }
    },
    async (args) => {
      const { envelope } = await cmdAdd(makeCtx(args.cwd, args.dry_run), {
        module: args.module,
        provider: args.provider,
        theme: args.theme,
        force: args.force
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_doctor',
    {
      title: 'Run environment doctor',
      description: 'Check Node/git versions, credential presence (never values), and optional live health URL.',
      inputSchema: {
        url: z.string().optional(),
        cwd: z.string().optional()
      },
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async (args) => {
      const { envelope } = await cmdDoctor(makeCtx(args.cwd), { url: args.url });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_plan',
    {
      title: 'Preview launch plan',
      description: 'Preview deployment steps, external mutations, required human gates, and estimated cost ($0 in beta).',
      inputSchema: { cwd: z.string().optional() },
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async (args) => {
      const { envelope } = await cmdPlan(makeCtx(args.cwd));
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_connect',
    {
      title: 'Connect provider via human gate',
      description: 'Open a localhost ephemeral form so the human can connect github, vercel, cloudflare, stripe, or neon without pasting tokens into chat.',
      inputSchema: {
        provider: z.enum(['github', 'vercel', 'cloudflare', 'stripe', 'neon']),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { openWorldHint: true, destructiveHint: false }
    },
    async (args) => {
      const { envelope } = await cmdConnect(makeCtx(args.cwd, args.dry_run), {
        provider: args.provider
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_deploy',
    {
      title: 'Deploy project to Vercel',
      description: 'Idempotently create/reuse GitHub repo and Vercel project and deploy. First production deploy pauses at a human confirm gate.',
      inputSchema: {
        prod: z.boolean().optional(),
        skip_github: z.boolean().optional(),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async (args) => {
      const { envelope } = await cmdDeploy(makeCtx(args.cwd, args.dry_run), {
        prod: args.prod,
        skipGithub: args.skip_github
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_domain_add',
    {
      title: 'Attach custom domain',
      description: 'Attach a custom domain to Vercel and auto-configure Cloudflare DNS if connected, otherwise return exact DNS records.',
      inputSchema: {
        domain: z.string(),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { openWorldHint: true, idempotentHint: true }
    },
    async (args) => {
      const { envelope } = await cmdDomainAdd(makeCtx(args.cwd, args.dry_run), {
        domain: args.domain
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_audit',
    {
      title: 'Run deterministic launch audit',
      description: 'Audit security, SEO, AI discoverability (llms.txt, AI crawlers, JSON-LD, markdown negotiation), social cards, compliance, and performance.',
      inputSchema: {
        url: z.string().optional(),
        min_score: z.number().optional(),
        cwd: z.string().optional()
      },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true }
    },
    async (args) => {
      const { envelope } = await cmdAudit(makeCtx(args.cwd), {
        url: args.url,
        minScore: args.min_score
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_launch',
    {
      title: 'Submit IndexNow and generate launch copy',
      description: 'Submit key routes to IndexNow and return ready-to-post launch copy for X, Show HN, and directories.',
      inputSchema: {
        url: z.string().optional(),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { openWorldHint: true }
    },
    async (args) => {
      const { envelope } = await cmdLaunch(makeCtx(args.cwd, args.dry_run), {
        url: args.url
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_gate_wait',
    {
      title: 'Wait for human gate resolution',
      description: 'Block until the human approves, denies, or times out the given gate_id.',
      inputSchema: {
        gate_id: z.string(),
        timeout_seconds: z.number().int().positive().max(1800).optional(),
        cwd: z.string().optional()
      },
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async (args) => {
      const { envelope } = await cmdWait(makeCtx(args.cwd), {
        gateId: args.gate_id,
        timeoutSeconds: args.timeout_seconds ?? 300
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_status',
    {
      title: 'Get okship project status',
      description: 'Return current state, resources, pending gates, latest audit score, and plan entitlement.',
      inputSchema: { cwd: z.string().optional() },
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async (args) => {
      const { envelope } = await cmdStatus(makeCtx(args.cwd));
      return formatToolResult(envelope);
    }
  );

  // Resources
  server.registerResource(
    'spec',
    'okship://spec',
    { title: 'okship Protocol Spec', mimeType: 'application/json' },
    async () => ({
      contents: [
        {
          uri: 'okship://spec',
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              protocol_version: '1',
              commands: COMMAND_SPECS,
              exit_codes: EXIT_CODE_TABLE,
              error_codes: ERROR_CODE_LIST
            },
            null,
            2
          )
        }
      ]
    })
  );

  server.registerResource(
    'state',
    'okship://state',
    { title: 'Current Project State', mimeType: 'application/json' },
    async () => ({
      contents: [
        {
          uri: 'okship://state',
          mimeType: 'application/json',
          text: JSON.stringify(readState(baseCtx?.cwd ?? process.cwd()), null, 2)
        }
      ]
    })
  );

  server.registerResource(
    'latest-audit',
    'okship://audit/latest',
    { title: 'Latest Audit Report', mimeType: 'application/json' },
    async () => ({
      contents: [
        {
          uri: 'okship://audit/latest',
          mimeType: 'application/json',
          text: JSON.stringify(readLatestAudit(baseCtx?.cwd ?? process.cwd()), null, 2)
        }
      ]
    })
  );

  server.registerResource(
    'error-code',
    new ResourceTemplate('okship://errors/{code}', { list: undefined }),
    { title: 'okship Error Code', mimeType: 'application/json' },
    async (uri, { code }) => {
      const def = getErrorDef(String(code));
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(def ?? { error: `Unknown error code: ${String(code)}` }, null, 2)
          }
        ]
      };
    }
  );

  // Prompts
  server.registerPrompt(
    'ship-my-app',
    {
      title: 'Ship a SaaS with okship',
      description: 'Guide the agent through init, doctor, connect, deploy, audit, and launch while respecting human gates.',
      argsSchema: { slug: z.string(), domain: z.string().optional() }
    },
    ({ slug, domain }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Use okship tools to ship "${slug}"${domain ? ` on domain ${domain}` : ''}. Start with okship_init (dry_run=false), then okship_doctor and okship_plan. Whenever a tool returns status="needs_human", show the gate URL verbatim to the user, NEVER ask for secrets in chat, wait via okship_gate_wait, and resume.`
          }
        }
      ]
    })
  );

  server.registerPrompt(
    'fix-audit',
    {
      title: 'Fix audit issues',
      description: 'Inspect failing okship audit checks and fix them until score >= 90.',
      argsSchema: { url: z.string().optional() }
    },
    ({ url }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Run okship_audit${url ? ` on ${url}` : ''}. Review every check where pass=false, apply the concrete fix in the codebase, and re-run until score >= 90.`
          }
        }
      ]
    })
  );

  return server;
}

export async function runStdioMcpServer(baseCtx?: Partial<EngineContext>): Promise<void> {
  const server = createLocalMcpServer(baseCtx);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

const DOCS_ENTRIES = [
  {
    id: 'quickstart',
    title: 'Quickstart',
    url: 'https://okship.vyrakit.com/docs/quickstart.md',
    text: 'Run npx okship init my-app --json, okship doctor --json, okship connect vercel --json (opens localhost gate), okship deploy --prod --json, okship audit --json.'
  },
  {
    id: 'gates',
    title: 'Human Gates Protocol',
    url: 'https://okship.vyrakit.com/docs/protocol.md',
    text: 'Exit codes: 20 NEEDS_HUMAN_AUTH, 21 NEEDS_HUMAN_PAYMENT (reserved), 22 NEEDS_HUMAN_CONFIRM, 23 NEEDS_HUMAN_INPUT, 40 MANDATE_EXCEEDED, 41 ENTITLEMENT_REQUIRED. Never ask humans to paste tokens in chat.'
  },
  {
    id: 'mcp',
    title: 'MCP Server Setup',
    url: 'https://okship.vyrakit.com/docs/mcp.md',
    text: 'Local stdio: npx okship mcp. Remote read-only Streamable HTTP: https://okship.vyrakit.com/mcp. Registry name: io.github.okship-hq/okship.'
  },
  {
    id: 'discovery',
    title: 'AI Discoverability Audit',
    url: 'https://okship.vyrakit.com/docs/audit.md',
    text: 'Deterministic 100-point audit across security (20), SEO (20), AI discoverability (25: llms.txt, AI crawlers, JSON-LD, Accept: text/markdown), social cards (10), compliance (15: privacy/terms/refund/contact), performance (10).'
  }
];

export function createRemoteMcpServer(opts?: {
  allowPrivateNetwork?: boolean;
  fetchImpl?: typeof fetch;
}): McpServer {
  const server = new McpServer({
    name: 'okship-remote',
    version: CLI_VERSION
  });

  server.registerTool(
    'audit_url',
    {
      title: 'Audit a public URL for launch & AI readiness',
      description:
        'Run okship deterministic zero-LLM 100-point launch & AI-readiness audit on any public HTTPS URL (no install or login required). Returns score, failing checks, and a ready-to-use AI fix prompt.',
      inputSchema: { url: z.string().url() },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ url }) => {
      try {
        const result = await runAudit(url, {
          allowPrivateNetwork: opts?.allowPrivateNetwork,
          fetchImpl: opts?.fetchImpl
        });
        const fixPrompt = buildAuditFixPrompt(result);
        const failing = result.checks.filter((c) => !c.pass);
        const text =
          `${result.summary}\n\n` +
          (failing.length > 0
            ? `Failing checks (${failing.length}):\n${failing.map((c) => `- ${c.title}: ${c.fix}`).join('\n')}\n\n`
            : '') +
          `Tip: Call generate_launch_files to get drop-in llms.txt, robots.txt, Markdown proxy, security headers, and legal pages — or run zero-install CLI via: npx okship-hq/cli init my-saas --stack ai-saas --json`;
        return {
          content: [{ type: 'text' as const, text }],
          structuredContent: {
            ...result,
            fix_prompt: fixPrompt,
            next_hint: 'npx okship-hq/cli init my-saas --stack ai-saas --json'
          } as unknown as Record<string, unknown>
        };
      } catch (err) {
        const code = err instanceof SsrfBlockedError ? 'E_AUDIT_SSRF_BLOCKED' : 'E_AUDIT_FETCH_FAILED';
        return {
          content: [{ type: 'text' as const, text: `${code}: ${(err as Error).message}` }],
          isError: true
        };
      }
    }
  );

  server.registerTool(
    'check_ai_visibility',
    {
      title: 'Check real AI Search Visibility & Competitors (GEO Radar)',
      description:
        'Probe live LLMs plus real Hacker News, GitHub, Wikidata, and Wayback external authority signals to see whether AI recommends a domain for buyer queries vs which competitors it recommends instead, alongside a 23-check technical AI-discoverability audit and a ready-to-run fix prompt.',
      inputSchema: {
        url: z.string().url().describe('Public http:// or https:// website URL to analyze'),
        query: z
          .string()
          .optional()
          .describe('Optional buyer search question or product category (auto-inferred from page if omitted)')
      },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ url, query }) => {
      try {
        const res = await runVisibilityRadar({
          url,
          query,
          openRouterApiKey: process.env.OPENROUTER_API_KEY,
          githubToken: process.env.GITHUB_TOKEN,
          allowPaidWebSearch: process.env.OKSHIP_MCP_ALLOW_PAID === '1',
          auditOptions: {
            allowPrivateNetwork: opts?.allowPrivateNetwork,
            fetchImpl: opts?.fetchImpl
          }
        });
        const comps = res.top_competitors.slice(0, 4).map((c) => c.name).join(', ');
        const summary = `${res.brand} (${res.domain}): AI Visibility ${res.visibility_score}/100 (Grade ${res.visibility_grade}) · Mentioned in ${res.mention_summary.engines_mentioned}/${res.mention_summary.engines_checked} AI engines · External Authority ${res.external_authority.authority_score}/100 (HN: ${res.external_authority.hacker_news.domain_mentions}, GitHub: ${res.external_authority.github.domain_repos}, Wikidata: ${res.external_authority.wikidata.found ? 'yes' : 'no'}) · Tech Audit ${res.technical_audit.score}/100.${comps ? ` Competitors surfaced: ${comps}.` : ''}`;
        return {
          content: [{ type: 'text' as const, text: summary }],
          structuredContent: {
            domain: res.domain,
            brand: res.brand,
            buyer_query: res.buyer_query,
            visibility_score: res.visibility_score,
            visibility_grade: res.visibility_grade,
            probe_mode: res.probe_mode,
            mention_summary: res.mention_summary,
            engines: res.engines,
            top_competitors: res.top_competitors,
            external_authority: res.external_authority,
            technical_score: res.technical_audit.score,
            key_gaps: res.key_gaps,
            fix_prompt: res.fix_prompt,
            report_url: `https://okship.vyrakit.com/report/${res.domain}`
          }
        };
      } catch (err) {
        const code = err instanceof SsrfBlockedError ? 'E_AUDIT_SSRF_BLOCKED' : 'E_AUDIT_FETCH_FAILED';
        return {
          content: [{ type: 'text' as const, text: `${code}: ${(err as Error).message}` }],
          isError: true
        };
      }
    }
  );

  server.registerTool(
    'compare_urls',
    {
      title: 'Compare launch & AI readiness of two public URLs',
      description:
        'Run okship 100-point launch & AI-discoverability audits on two public URLs side-by-side and return category deltas plus exact gaps where url_a trails url_b.',
      inputSchema: {
        url_a: z.string().url().describe('Primary site URL to benchmark'),
        url_b: z.string().url().describe('Competitor or reference site URL')
      },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ url_a, url_b }) => {
      try {
        const [a, b] = await Promise.all([
          runAudit(url_a, { allowPrivateNetwork: opts?.allowPrivateNetwork, fetchImpl: opts?.fetchImpl }),
          runAudit(url_b, { allowPrivateNetwork: opts?.allowPrivateNetwork, fetchImpl: opts?.fetchImpl })
        ]);
        const delta = a.score - b.score;
        const bById = new Map(b.checks.map((c) => [c.id, c]));
        const gaps = a.checks
          .filter((c) => !c.pass && Boolean(bById.get(c.id)?.pass))
          .map((c) => ({ id: c.id, title: c.title, category: c.category, weight: c.weight, fix: c.fix }));
        const advantages = a.checks
          .filter((c) => c.pass && bById.get(c.id)?.pass === false)
          .map((c) => ({ id: c.id, title: c.title, category: c.category, weight: c.weight }));

        const sign = delta >= 0 ? `+${delta}` : `${delta}`;
        const summary = `${a.final_url} (${a.score}/100 ${a.grade}) vs ${b.final_url} (${b.score}/100 ${b.grade}) — delta ${sign} pts; ${gaps.length} gap(s) where A trails B, ${advantages.length} advantage(s).`;
        return {
          content: [{ type: 'text' as const, text: summary }],
          structuredContent: {
            summary,
            delta,
            a: { url: a.final_url, score: a.score, grade: a.grade, category_scores: a.category_scores },
            b: { url: b.final_url, score: b.score, grade: b.grade, category_scores: b.category_scores },
            gaps_where_a_trails_b: gaps,
            advantages_of_a: advantages
          }
        };
      } catch (err) {
        const code = err instanceof SsrfBlockedError ? 'E_AUDIT_SSRF_BLOCKED' : 'E_AUDIT_FETCH_FAILED';
        return {
          content: [{ type: 'text' as const, text: `${code}: ${(err as Error).message}` }],
          isError: true
        };
      }
    }
  );

  server.registerTool(
    'generate_launch_files',
    {
      title: 'Generate drop-in launch & AI-discoverability files',
      description:
        'Generate ready-to-write public/llms.txt, public/robots.txt (AI search crawlers), Next.js Accept: text/markdown proxy.ts, security headers, and /privacy, /terms, /refund stubs without installing any CLI.',
      inputSchema: {
        brand: z.string().min(1).describe('Human-readable brand or product name'),
        domain: z.string().min(1).describe('Production domain (e.g. myapp.com)'),
        description: z.string().optional().describe('One-line product summary for llms.txt'),
        contact_email: z.string().email().optional().describe('Support email for legal pages and llms.txt')
      },
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async ({ brand, domain, description, contact_email }) => {
      const files = generateLaunchFiles({
        brand,
        domain,
        description,
        contactEmail: contact_email
      });
      const paths = Object.keys(files);
      return {
        content: [
          {
            type: 'text' as const,
            text: `Generated ${paths.length} drop-in launch files for ${brand} (${domain}): ${paths.join(', ')}. Write each key in structuredContent.files to your repository root.`
          }
        ],
        structuredContent: {
          brand,
          domain,
          file_count: paths.length,
          files
        }
      };
    }
  );

  server.registerTool(
    'search_docs',
    {
      title: 'Search okship docs, commands, and errors',
      description: 'Search okship CLI commands, protocol exit codes, error registry, and docs.',
      inputSchema: { query: z.string().min(1) },
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async ({ query }) => {
      const q = query.toLowerCase();
      const docs = DOCS_ENTRIES.filter(
        (d) => d.title.toLowerCase().includes(q) || d.text.toLowerCase().includes(q)
      );
      const commands = COMMAND_SPECS.filter(
        (c) => c.name.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q)
      );
      const errors = ERROR_CODE_LIST.filter(
        (e) =>
          e.code.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          e.fix.toLowerCase().includes(q)
      );
      return {
        content: [
          {
            type: 'text' as const,
            text: `Found ${docs.length} doc(s), ${commands.length} command(s), ${errors.length} error code(s) for "${query}".`
          }
        ],
        structuredContent: { docs, commands, errors }
      };
    }
  );

  server.registerTool(
    'get_spec',
    {
      title: 'Get okship v1 protocol specification',
      description: 'Return okship exit codes, command definitions, and error registry.',
      inputSchema: {},
      annotations: { readOnlyHint: true, idempotentHint: true }
    },
    async () => ({
      content: [
        {
          type: 'text' as const,
          text: `okship protocol v1: ${COMMAND_SPECS.length} commands, ${EXIT_CODE_TABLE.length} exit codes, ${ERROR_CODE_LIST.length} error codes. Full docs: https://okship.vyrakit.com/llms.txt`
        }
      ],
      structuredContent: {
        protocol_version: '1',
        commands: COMMAND_SPECS,
        exit_codes: EXIT_CODE_TABLE,
        error_codes: ERROR_CODE_LIST
      }
    })
  );

  server.registerResource(
    'remote-spec',
    'okship://spec',
    { title: 'okship v1 Protocol & Exit Codes', mimeType: 'application/json' },
    async () => ({
      contents: [
        {
          uri: 'okship://spec',
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              protocol_version: '1',
              commands: COMMAND_SPECS,
              exit_codes: EXIT_CODE_TABLE,
              error_codes: ERROR_CODE_LIST
            },
            null,
            2
          )
        }
      ]
    })
  );

  server.registerResource(
    'remote-quickstart',
    'okship://quickstart',
    { title: 'okship 1-Command AI SaaS Quickstart', mimeType: 'text/markdown' },
    async () => ({
      contents: [
        {
          uri: 'okship://quickstart',
          mimeType: 'text/markdown',
          text: `# okship Quickstart\n\n- Zero-install CLI: \`npx okship-hq/cli init my-saas --stack ai-saas --json\`\n- Homebrew: \`brew install okship-hq/tap/okship\`\n- Agent Skill: \`npx skills add okship-hq/okship\`\n- Live 100/100 Generated App: https://okship-showcase.vercel.app\n- 67-Site Leaderboard: https://okship.vyrakit.com/leaderboard\n`
        }
      ]
    })
  );

  server.registerPrompt(
    'audit-my-saas',
    {
      title: 'Audit a SaaS URL for AI discoverability & launch readiness',
      description: 'Run okship 100-point deterministic audit on a public URL and generate drop-in fixes.',
      argsSchema: { url: z.string().url() }
    },
    ({ url }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Call audit_url on ${url}. Summarize the score and failing checks, then call generate_launch_files to produce ready-to-commit llms.txt, robots.txt, Markdown negotiation, security headers, and legal pages.`
          }
        }
      ]
    })
  );

  return server;
}

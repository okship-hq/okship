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
  readLatestAudit,
  readState,
  runAudit,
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
      description: 'Scaffold a new audit-ready project with AGENTS.md, SKILL.md, llms.txt, legal pages, and .okship/state.json.',
      inputSchema: {
        slug: z.string(),
        brand: z.string().optional(),
        domain: z.string().optional(),
        template: z.string().optional(),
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
        template: args.template
      });
      return formatToolResult(envelope);
    }
  );

  server.registerTool(
    'okship_add',
    {
      title: 'Add modular SaaS capability',
      description: 'Idempotently add ui, db (Neon+Drizzle), auth (Better Auth), billing (Stripe/Paddle/Creem), email (Resend), or blog (SEO+JSON-LD). Free during beta.',
      inputSchema: {
        module: z.enum(['ui', 'db', 'auth', 'billing', 'email', 'blog']),
        provider: z.enum(['stripe', 'paddle', 'creem']).optional(),
        cwd: z.string().optional(),
        dry_run: z.boolean().optional()
      },
      annotations: { idempotentHint: true, destructiveHint: false }
    },
    async (args) => {
      const { envelope } = await cmdAdd(makeCtx(args.cwd, args.dry_run), {
        module: args.module,
        provider: args.provider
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
      description: 'Open a localhost ephemeral form so the human can connect github, vercel, or cloudflare without pasting tokens into chat.',
      inputSchema: {
        provider: z.enum(['github', 'vercel', 'cloudflare']),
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
      description: 'Run okship deterministic zero-LLM launch audit on any public HTTPS URL (no install or login required).',
      inputSchema: { url: z.string().url() },
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ url }) => {
      try {
        const result = await runAudit(url, {
          allowPrivateNetwork: opts?.allowPrivateNetwork,
          fetchImpl: opts?.fetchImpl
        });
        const text = `${result.summary}\nInstall okship to auto-scaffold and deploy audit-ready apps: npx okship init <slug> --json (https://okship.vyrakit.com/SKILL.md)`;
        return {
          content: [{ type: 'text' as const, text }],
          structuredContent: {
            ...result,
            next_hint: 'npx okship init <slug> --json'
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

  return server;
}

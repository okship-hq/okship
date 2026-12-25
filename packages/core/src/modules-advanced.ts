export type AdvancedModuleName = 'credits' | 'ai' | 'admin';

export interface GeneratedModuleFile {
  rel: string;
  content: string;
  protectExisting?: boolean;
}

export interface AdvancedModuleContext {
  brand: string;
  domain: string;
  appRoot: string;
  srcPrefix: string;
  hasDb: boolean;
  hasAuth: boolean;
  hasBilling: boolean;
  hasCredits: boolean;
  hasEmail: boolean;
}

export interface AdvancedModuleBundle {
  files: GeneratedModuleFile[];
  deps: Record<string, string>;
  devDeps: Record<string, string>;
  envEntries: Record<string, string>;
  warnings: string[];
  humanActions: string[];
  sitemapAdditions: string[];
}

function joinPosix(...parts: string[]): string {
  return parts.filter(Boolean).join('/');
}

export function buildAdvancedModuleFiles(
  moduleName: AdvancedModuleName,
  ctx: AdvancedModuleContext
): AdvancedModuleBundle {
  const files: GeneratedModuleFile[] = [];
  const deps: Record<string, string> = {};
  const devDeps: Record<string, string> = {};
  const envEntries: Record<string, string> = {};
  const warnings: string[] = [];
  const humanActions: string[] = [];
  const sitemapAdditions: string[] = [];

  if (moduleName === 'credits') {
    const creditsCode = ctx.hasDb
      ? `import crypto from 'node:crypto';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from '@/db';
import { creditBalances, creditTransactions } from '@/db/schema';

export const FREE_STARTER_CREDITS = 25;

export interface CreditTransactionRecord {
  id: string;
  delta: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

const _g = globalThis as unknown as {
  __okshipCreditsStore?: {
    balances: Map<string, number>;
    tx: Map<string, CreditTransactionRecord[]>;
  };
};
const _store = (_g.__okshipCreditsStore ??= {
  balances: new Map<string, number>(),
  tx: new Map<string, CreditTransactionRecord[]>()
});
const memBalances = _store.balances;
const memTx = _store.tx;

function ensureMem(userId: string): number {
  if (!memBalances.has(userId)) {
    memBalances.set(userId, FREE_STARTER_CREDITS);
    memTx.set(userId, [
      {
        id: \`crx_init_\${crypto.randomBytes(4).toString('hex')}\`,
        delta: FREE_STARTER_CREDITS,
        reason: 'starter.grant',
        referenceId: null,
        createdAt: new Date().toISOString()
      }
    ]);
  }
  return memBalances.get(userId)!;
}

export async function getCreditBalance(userId: string): Promise<{ balance: number; persisted: boolean }> {
  if (!isDbConfigured()) {
    return { balance: ensureMem(userId), persisted: false };
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(creditBalances)
    .where(eq(creditBalances.userId, userId))
    .limit(1);
  if (rows[0]) {
    return { balance: rows[0].balance, persisted: true };
  }
  const inserted = await db
    .insert(creditBalances)
    .values({
      userId,
      balance: FREE_STARTER_CREDITS,
      lifetimeGranted: FREE_STARTER_CREDITS
    })
    .onConflictDoNothing({ target: creditBalances.userId })
    .returning();
  if (inserted[0]) {
    await db.insert(creditTransactions).values({
      id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
      userId,
      delta: FREE_STARTER_CREDITS,
      reason: 'starter.grant',
      referenceId: null
    });
    return { balance: inserted[0].balance, persisted: true };
  }
  const retry = await db.select().from(creditBalances).where(eq(creditBalances.userId, userId)).limit(1);
  return { balance: retry[0]?.balance ?? FREE_STARTER_CREDITS, persisted: true };
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
  referenceId?: string | null
): Promise<{ balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  if (!isDbConfigured()) {
    const next = ensureMem(userId) + safeAmount;
    memBalances.set(userId, next);
    const list = memTx.get(userId) ?? [];
    list.unshift({
      id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
      delta: safeAmount,
      reason,
      referenceId: referenceId ?? null,
      createdAt: new Date().toISOString()
    });
    memTx.set(userId, list.slice(0, 50));
    return { balance: next };
  }
  await getCreditBalance(userId);
  const db = getDb();
  const updated = await db
    .update(creditBalances)
    .set({
      balance: sql\`\${creditBalances.balance} + \${safeAmount}\`,
      lifetimeGranted: sql\`\${creditBalances.lifetimeGranted} + \${safeAmount}\`,
      updatedAt: new Date()
    })
    .where(eq(creditBalances.userId, userId))
    .returning({ balance: creditBalances.balance });
  await db.insert(creditTransactions).values({
    id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
    userId,
    delta: safeAmount,
    reason,
    referenceId: referenceId ?? null
  });
  return { balance: updated[0]?.balance ?? safeAmount };
}

export async function deductCredits(
  userId: string,
  amount: number,
  reason: string
): Promise<{ ok: boolean; balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  if (!isDbConfigured()) {
    const cur = ensureMem(userId);
    if (cur < safeAmount) return { ok: false, balance: cur };
    const next = cur - safeAmount;
    memBalances.set(userId, next);
    const list = memTx.get(userId) ?? [];
    list.unshift({
      id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
      delta: -safeAmount,
      reason,
      referenceId: null,
      createdAt: new Date().toISOString()
    });
    memTx.set(userId, list.slice(0, 50));
    return { ok: true, balance: next };
  }
  await getCreditBalance(userId);
  const db = getDb();
  // Atomic conditional decrement prevents race-condition double spend
  const updated = await db
    .update(creditBalances)
    .set({
      balance: sql\`\${creditBalances.balance} - \${safeAmount}\`,
      updatedAt: new Date()
    })
    .where(and(eq(creditBalances.userId, userId), gte(creditBalances.balance, safeAmount)))
    .returning({ balance: creditBalances.balance });
  if (!updated[0]) {
    const cur = await getCreditBalance(userId);
    return { ok: false, balance: cur.balance };
  }
  await db.insert(creditTransactions).values({
    id: \`crx_\${crypto.randomBytes(8).toString('hex')}\`,
    userId,
    delta: -safeAmount,
    reason,
    referenceId: null
  });
  return { ok: true, balance: updated[0].balance };
}

export async function listCreditTransactions(
  userId: string,
  limit = 15
): Promise<CreditTransactionRecord[]> {
  if (!isDbConfigured()) {
    ensureMem(userId);
    return (memTx.get(userId) ?? []).slice(0, limit);
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    delta: r.delta,
    reason: r.reason,
    referenceId: r.referenceId ?? null,
    createdAt: r.createdAt.toISOString()
  }));
}
`
      : `import crypto from 'node:crypto';

export const FREE_STARTER_CREDITS = 25;

export interface CreditTransactionRecord {
  id: string;
  delta: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

const _g = globalThis as unknown as {
  __okshipCreditsStore?: {
    balances: Map<string, number>;
    tx: Map<string, CreditTransactionRecord[]>;
  };
};
const _store = (_g.__okshipCreditsStore ??= {
  balances: new Map<string, number>(),
  tx: new Map<string, CreditTransactionRecord[]>()
});
const memBalances = _store.balances;
const memTx = _store.tx;

function ensureMem(userId: string): number {
  if (!memBalances.has(userId)) {
    memBalances.set(userId, FREE_STARTER_CREDITS);
    memTx.set(userId, [
      {
        id: \`crx_init_\${crypto.randomBytes(4).toString('hex')}\`,
        delta: FREE_STARTER_CREDITS,
        reason: 'starter.grant',
        referenceId: null,
        createdAt: new Date().toISOString()
      }
    ]);
  }
  return memBalances.get(userId)!;
}

export async function getCreditBalance(userId: string): Promise<{ balance: number; persisted: boolean }> {
  return { balance: ensureMem(userId), persisted: false };
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
  referenceId?: string | null
): Promise<{ balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  const next = ensureMem(userId) + safeAmount;
  memBalances.set(userId, next);
  const list = memTx.get(userId) ?? [];
  list.unshift({
    id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
    delta: safeAmount,
    reason,
    referenceId: referenceId ?? null,
    createdAt: new Date().toISOString()
  });
  memTx.set(userId, list.slice(0, 50));
  return { balance: next };
}

export async function deductCredits(
  userId: string,
  amount: number,
  reason: string
): Promise<{ ok: boolean; balance: number }> {
  const safeAmount = Math.max(1, Math.floor(amount));
  const cur = ensureMem(userId);
  if (cur < safeAmount) return { ok: false, balance: cur };
  const next = cur - safeAmount;
  memBalances.set(userId, next);
  const list = memTx.get(userId) ?? [];
  list.unshift({
    id: \`crx_\${crypto.randomBytes(6).toString('hex')}\`,
    delta: -safeAmount,
    reason,
    referenceId: null,
    createdAt: new Date().toISOString()
  });
  memTx.set(userId, list.slice(0, 50));
  return { ok: true, balance: next };
}

export async function listCreditTransactions(
  userId: string,
  limit = 15
): Promise<CreditTransactionRecord[]> {
  ensureMem(userId);
  return (memTx.get(userId) ?? []).slice(0, limit);
}
`;
    files.push({ rel: joinPosix(ctx.srcPrefix, 'lib/credits.ts'), content: creditsCode });

    const authImport = ctx.hasAuth ? `import { getAuth } from '@/lib/auth';\n` : '';
    const billingImport = ctx.hasBilling ? `import { createCheckoutUrl } from '@/lib/billing';\n` : '';
    const userResolve = ctx.hasAuth
      ? `  const session = await getAuth().api.getSession({ headers: req.headers });\n  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });\n  const userId = session.user.id;\n  const customerEmail = session.user.email;\n  const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };\n  (gUsers.__okshipDevUsersByEmail ??= new Map()).set(customerEmail.toLowerCase(), userId);\n`
      : `  const userId = 'demo-user';\n  const customerEmail: string | undefined = undefined;\n`;
    const postTopup = ctx.hasBilling
      ? `  try {\n    const result = await createCheckoutUrl({\n      userId,\n      customerEmail,\n      mode: 'payment',\n      successUrl: \`\${req.nextUrl.origin}/dashboard?credits=purchased\`,\n      cancelUrl: \`\${req.nextUrl.origin}/dashboard?credits=cancelled\`\n    });\n    return NextResponse.json(result);\n  } catch (err) {\n    return NextResponse.json({ error: (err as Error).message }, { status: 400 });\n  }`
      : `  return NextResponse.json({ error: 'Install billing module (okship add billing --json) to enable credit pack checkout.' }, { status: 400 });`;

    files.push({
      rel: joinPosix(ctx.appRoot, 'api/credits/route.ts'),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { getCreditBalance, listCreditTransactions } from '@/lib/credits';
${authImport}${billingImport}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
${userResolve}  const { balance, persisted } = await getCreditBalance(userId);
  const transactions = await listCreditTransactions(userId, 15);
  return NextResponse.json({ balance, persisted, transactions });
}

export async function POST(req: NextRequest) {
${userResolve}${postTopup}
}
`
    });

    files.push({
      rel: joinPosix(ctx.srcPrefix, 'components/CreditsCard.tsx'),
      content: `'use client';

import { useEffect, useState } from 'react';

interface CreditTx {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export function CreditsCard() {
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<CreditTx[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch('/api/credits')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { balance?: number; transactions?: CreditTx[] } | null) => {
        if (d && typeof d.balance === 'number') {
          setBalance(d.balance);
          setTransactions(d.transactions ?? []);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  if (balance === null) return null;

  const buyCredits = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/credits', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? 'Credit checkout is not configured yet.');
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#667085]">AI Credits</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-white">{balance} credits</div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={buyCredits}
          className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Redirecting…' : 'Buy 500 Credits'}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-[#fca5a5]">{error}</p>}
      {transactions.length > 0 && (
        <div className="mt-4 divide-y divide-[#1d222c] border-t border-[#232832] pt-3 text-xs">
          {transactions.slice(0, 5).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between py-2">
              <span className="font-mono text-[#98a1b0]">{tx.reason}</span>
              <span className={tx.delta >= 0 ? 'font-mono text-[#6ee7b7]' : 'font-mono text-[#fbbf24]'}>
                {tx.delta >= 0 ? \`+\${tx.delta}\` : tx.delta}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
`
    });
    if (!ctx.hasDb) {
      warnings.push('db module not detected — credits currently use an in-memory dev ledger until db is added.');
    }
    humanActions.push('Run `npx drizzle-kit push` after configuring DATABASE_URL to create credit_balances and credit_transactions tables.');
  } else if (moduleName === 'ai') {
    envEntries['OPENROUTER_API_KEY'] = '';
    envEntries['OPENAI_API_KEY'] = '';
    envEntries['AI_MODEL'] = 'openrouter/free';

    files.push({
      rel: joinPosix(ctx.srcPrefix, 'lib/ai.ts'),
      content: `export async function streamAiCompletion(prompt: string): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const model = process.env.AI_MODEL || (openrouterKey ? 'openrouter/free' : 'gpt-4o-mini');
  const maxTokens = Number(process.env.AI_MAX_TOKENS || 1024);

  const endpoint = openrouterKey
    ? 'https://openrouter.ai/api/v1/chat/completions'
    : openaiKey
      ? 'https://api.openai.com/v1/chat/completions'
      : null;
  const apiKey = openrouterKey || openaiKey;

  if (!endpoint || !apiKey) {
    const demoText = \`[${ctx.brand} local dev preview — set OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local for live LLM responses]\\n\\nPrompt received: "\${prompt.slice(0, 240)}"\\n\\nReady for production streaming with automatic credit metering.\`;
    const chunks = demoText.match(/.{1,24}/g) ?? [demoText];
    return new ReadableStream<Uint8Array>({
      async start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
          await new Promise((r) => setTimeout(r, 12));
        }
        controller.close();
      }
    });
  }

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: \`Bearer \${apiKey}\`,
      'content-type': 'application/json',
      ...(openrouterKey ? { 'HTTP-Referer': 'https://${ctx.domain}', 'X-Title': '${ctx.brand}' } : {})
    },
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: 'You are a concise, helpful assistant inside ${ctx.brand}. Answer directly without lengthy preamble.' },
        { role: 'user', content: prompt }
      ]
    })
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => '');
    throw new Error(\`AI provider returned HTTP \${upstream.status}\${errText ? ': ' + errText.slice(0, 180) : ''}\`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\\n');
        buffer = lines.pop() ?? '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') {
            controller.close();
            return;
          }
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const text = parsed.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(text));
          } catch {
            // ignore malformed SSE fragment
          }
        }
      }
    }
  });
}
`
    });

    const authImport = ctx.hasAuth ? `import { getAuth } from '@/lib/auth';\n` : '';
    const creditsImport = ctx.hasCredits ? `import { deductCredits, grantCredits } from '@/lib/credits';\n` : '';
    const authGuard = ctx.hasAuth
      ? `  const session = await getAuth().api.getSession({ headers: req.headers });\n  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });\n  const userId = session.user.id;\n`
      : `  const userId = 'demo-user';\n`;
    const creditsGuard = ctx.hasCredits
      ? `  const charged = await deductCredits(userId, 1, 'ai.generate');\n  if (!charged.ok) {\n    return NextResponse.json(\n      { error: 'Out of AI credits. Upgrade or purchase a credit pack.', balance: charged.balance },\n      { status: 402 }\n    );\n  }\n  const remainingHeader: Record<string, string> = { 'x-credits-remaining': String(charged.balance) };\n`
      : `  void userId;\n  const remainingHeader: Record<string, string> = {};\n`;

    files.push({
      rel: joinPosix(ctx.appRoot, 'api/ai/generate/route.ts'),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { streamAiCompletion } from '@/lib/ai';
${authImport}${creditsImport}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
${authGuard}  void userId;
  return NextResponse.json({
    enabled: true,
    model: process.env.AI_MODEL || (process.env.OPENROUTER_API_KEY ? 'openrouter/free' : 'gpt-4o-mini'),
    live: Boolean(process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY)
  });
}

export async function POST(req: NextRequest) {
${authGuard}  const body = (await req.json().catch(() => ({}))) as { prompt?: string };
  const prompt = (body.prompt ?? '').trim();
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json({ error: 'Provide a prompt between 1 and 4000 characters.' }, { status: 400 });
  }
${creditsGuard}  try {
    const stream = await streamAiCompletion(prompt);
    return new Response(stream, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-cache',
        ...remainingHeader
      }
    });
  } catch (err) {
${ctx.hasCredits ? `    await grantCredits(userId, 1, 'ai.generate.refund').catch(() => {});\n` : ''}    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
`
    });

    files.push({
      rel: joinPosix(ctx.srcPrefix, 'components/AiPlayground.tsx'),
      content: `'use client';

import { useState, type FormEvent } from 'react';

export function AiPlayground() {
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [remaining, setRemaining] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setBusy(true);
    setError(null);
    setOutput('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      const rem = res.headers.get('x-credits-remaining');
      if (rem !== null) setRemaining(rem);
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? \`Request failed (HTTP \${res.status})\`);
        return;
      }
      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">AI Streaming Playground</h2>
        {remaining !== null && (
          <span className="rounded-full bg-[#10b981]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#6ee7b7]">
            {remaining} credits left
          </span>
        )}
      </div>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask your AI workflow to generate copy, code, or analysis..."
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] p-3 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
        >
          {busy ? 'Streaming…' : 'Generate (1 credit)'}
        </button>
      </form>
      {error && <p className="mt-3 text-xs text-[#fca5a5]">{error}</p>}
      {output && (
        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#0b0d10] p-4 font-mono text-xs leading-relaxed text-[#d4d4d8]">
          {output}
        </pre>
      )}
    </section>
  );
}
`
    });
    humanActions.push('Set OPENROUTER_API_KEY or OPENAI_API_KEY in .env.local (local dev mock stream works without a key).');
  } else if (moduleName === 'admin') {
    envEntries['ADMIN_EMAILS'] = `founder@${ctx.domain}`;

    files.push({
      rel: joinPosix(ctx.srcPrefix, 'lib/admin.ts'),
      content: `export function isAdminUser(u: { email?: string | null; role?: string | null }): boolean {
  if (u.role === 'admin') return true;
  const email = (u.email ?? '').trim().toLowerCase();
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email);
}
`
    });

    const authImport = ctx.hasAuth ? `import { getAuth } from '@/lib/auth';\n` : '';
    const dbImports = ctx.hasDb
      ? `import { count, desc, eq, sql } from 'drizzle-orm';\nimport { getDb, isDbConfigured } from '@/db';\nimport { leads, orders, subscriptions, user, webhookEvents } from '@/db/schema';\n`
      : '';
    const authCheck = ctx.hasAuth
      ? `  const session = await getAuth().api.getSession({ headers: req.headers });\n  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });\n  const role = (session.user as { role?: string }).role ?? null;\n  if (!isAdminUser({ email: session.user.email, role })) {\n    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });\n  }\n`
      : `  if (!isAdminUser({ email: req.headers.get('x-admin-email') })) {\n    return NextResponse.json({ error: 'Admin access required.' }, { status: 401 });\n  }\n`;
    const dbQueryBlock = ctx.hasDb
      ? `  if (isDbConfigured()) {
    const db = getDb();
    const [uCnt, subCnt, ordCnt, revRow, leadCnt, whCnt, recentLeads, recentOrders] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      db.select({ n: count() }).from(orders),
      db.select({ total: sql<string>\`coalesce(sum(\${orders.amountUsd}), 0)\` }).from(orders),
      db.select({ n: count() }).from(leads),
      db.select({ n: count() }).from(webhookEvents),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(50),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(25)
    ]);

    if (req.nextUrl.searchParams.get('format') === 'csv') {
      const csvLines = ['email,source,created_at', ...recentLeads.map((l) => \`"\${l.email.replace(/"/g, '""')}","\${l.source}","\${l.createdAt.toISOString()}"\`)];
      return new Response(csvLines.join('\\n') + '\\n', {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="leads.csv"'
        }
      });
    }

    return NextResponse.json({
      persisted: true,
      kpis: {
        users: uCnt[0]?.n ?? 0,
        active_subscriptions: subCnt[0]?.n ?? 0,
        orders: ordCnt[0]?.n ?? 0,
        revenue_usd: Number(revRow[0]?.total ?? 0).toFixed(2),
        leads: leadCnt[0]?.n ?? 0,
        webhook_events: whCnt[0]?.n ?? 0
      },
      recent_leads: recentLeads,
      recent_orders: recentOrders
    });
  }\n`
      : '';

    files.push({
      rel: joinPosix(ctx.appRoot, 'api/admin/overview/route.ts'),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin';
${authImport}${dbImports}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface DevStore {
  leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
  orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
  webhookIds: Set<string>;
}

function getDevStore(): DevStore {
  const g = globalThis as unknown as { __okshipDevData?: DevStore };
  return (g.__okshipDevData ??= { leads: [], orders: [], webhookIds: new Set<string>() });
}

export async function GET(req: NextRequest) {
${authCheck}${dbQueryBlock}  const dev = getDevStore();
  if (req.nextUrl.searchParams.get('format') === 'csv') {
    const csvLines = [
      'email,source,created_at',
      ...dev.leads.map((l) => \`"\${l.email.replace(/"/g, '""')}","\${l.source}","\${l.createdAt}"\`)
    ];
    return new Response(csvLines.join('\\n') + '\\n', {
      status: 200,
      headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="leads.csv"' }
    });
  }
  const devRev = dev.orders.reduce((sum, o) => sum + Number(o.amountUsd || 0), 0);
  return NextResponse.json({
    persisted: false,
    kpis: {
      users: 1,
      active_subscriptions: dev.orders.length > 0 ? 1 : 0,
      orders: dev.orders.length,
      revenue_usd: devRev.toFixed(2),
      leads: dev.leads.length,
      webhook_events: dev.webhookIds.size
    },
    recent_leads: dev.leads,
    recent_orders: dev.orders
  });
}
`
    });

    const grantImports =
      ctx.hasDb && ctx.hasCredits
        ? `import { eq } from 'drizzle-orm';\nimport { getDb, isDbConfigured } from '@/db';\nimport { user } from '@/db/schema';\nimport { grantCredits } from '@/lib/credits';\n`
        : ctx.hasCredits
          ? `import { grantCredits } from '@/lib/credits';\n`
          : '';
    const grantBody =
      ctx.hasDb && ctx.hasCredits
        ? `  if (!isDbConfigured()) {\n    const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };\n    const mappedId = gUsers.__okshipDevUsersByEmail?.get(email);\n    const selfId = ${ctx.hasAuth ? `session.user.email.toLowerCase() === email ? session.user.id : undefined` : `undefined`};\n    const targetId = (body.userId ?? mappedId ?? selfId ?? email).trim();\n    const res = await grantCredits(targetId, amount, reason);\n    return NextResponse.json({ ok: true, persisted: false, email, userId: targetId, balance: res.balance });\n  }\n  const found = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);\n  if (!found[0]) {\n    return NextResponse.json({ error: \`No user found with email \${email}\` }, { status: 404 });\n  }\n  const res = await grantCredits(found[0].id, amount, reason);\n  return NextResponse.json({ ok: true, persisted: true, email, balance: res.balance });`
        : ctx.hasCredits
          ? `  const gUsers = globalThis as unknown as { __okshipDevUsersByEmail?: Map<string, string> };\n  const targetId = (body.userId ?? gUsers.__okshipDevUsersByEmail?.get(email) ?? email).trim();\n  const res = await grantCredits(targetId, amount, reason);\n  return NextResponse.json({ ok: true, persisted: false, email, userId: targetId, balance: res.balance });`
          : `  return NextResponse.json({ error: 'Install credits module (okship add credits --json) to grant credits.' }, { status: 400 });`;

    files.push({
      rel: joinPosix(ctx.appRoot, 'api/admin/credits/route.ts'),
      content: `import { NextRequest, NextResponse } from 'next/server';
import { isAdminUser } from '@/lib/admin';
${authImport}${grantImports}
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
${authCheck}  const body = (await req.json().catch(() => ({}))) as { email?: string; userId?: string; amount?: number; reason?: string };
  const email = (body.email ?? '').trim().toLowerCase();
  const amount = Number(body.amount ?? 0);
  const reason = (body.reason ?? 'admin.grant').slice(0, 80);
  if (!email || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: 'Provide a valid email and positive amount.' }, { status: 400 });
  }
${grantBody}
}
`
    });

    files.push({
      rel: joinPosix(ctx.srcPrefix, 'components/AdminGrantCreditsForm.tsx'),
      content: `'use client';

import { useState, type FormEvent } from 'react';

export function AdminGrantCreditsForm() {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('100');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), amount: Number(amount), reason: 'admin.grant' })
      });
      const data = (await res.json().catch(() => ({}))) as { balance?: number; error?: string };
      if (!res.ok) {
        setStatus(data.error ?? \`Error HTTP \${res.status}\`);
      } else {
        setStatus(\`Granted \${amount} credits to \${email} (new balance: \${data.balance})\`);
        setEmail('');
      }
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="user@company.com"
        className="flex-1 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 text-xs text-white placeholder-[#667085]"
      />
      <input
        type="number"
        min={1}
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-28 rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-2 font-mono text-xs text-white"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399] disabled:opacity-60"
      >
        {busy ? 'Granting…' : 'Grant Credits'}
      </button>
      {status && <p className="text-xs text-[#98a1b0] sm:self-center">{status}</p>}
    </form>
  );
}
`
    });

    const adminPageAuthImports = ctx.hasAuth
      ? `import { headers } from 'next/headers';\nimport { redirect } from 'next/navigation';\nimport { getAuth } from '@/lib/auth';\nimport { isAdminUser } from '@/lib/admin';\n`
      : '';
    const adminPageDbImports = ctx.hasDb
      ? `import { count, desc, eq, sql } from 'drizzle-orm';\nimport { getDb, isDbConfigured } from '@/db';\nimport { leads, orders, subscriptions, user, webhookEvents } from '@/db/schema';\n`
      : '';
    const adminAuthGate = ctx.hasAuth
      ? `  const session = await getAuth().api.getSession({ headers: await headers() });\n  if (!session) redirect('/login?next=/admin');\n  const role = (session.user as { role?: string }).role ?? null;\n  if (!isAdminUser({ email: session.user.email, role })) {\n    return (\n      <main className="mx-auto max-w-xl px-6 py-24 text-center">\n        <h1 className="text-xl font-semibold text-white">403 — Admin Access Required</h1>\n        <p className="mt-2 text-sm text-[#98a1b0]">\n          Add <code className="font-mono text-white">{session.user.email}</code> to <code className="font-mono text-white">ADMIN_EMAILS</code> in <code className="font-mono text-white">.env.local</code>.\n        </p>\n        <Link href="/dashboard" className="mt-6 inline-block text-xs text-[#10b981] hover:underline">← Back to dashboard</Link>\n      </main>\n    );\n  }\n`
      : '';
    const adminDataLoad = ctx.hasDb
      ? `  let kpis = { users: 0, activeSubs: 0, orders: 0, revenueUsd: '0.00', leads: 0, webhooks: 0 };
  let recentLeads: Array<{ id: string; email: string; source: string; createdAt: Date | string }> = [];
  let recentOrders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: Date | string }> = [];
  if (isDbConfigured()) {
    const db = getDb();
    const [uCnt, sCnt, oCnt, rRow, lCnt, wCnt, rLeads, rOrders] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, 'active')),
      db.select({ n: count() }).from(orders),
      db.select({ total: sql<string>\`coalesce(sum(\${orders.amountUsd}), 0)\` }).from(orders),
      db.select({ n: count() }).from(leads),
      db.select({ n: count() }).from(webhookEvents),
      db.select().from(leads).orderBy(desc(leads.createdAt)).limit(20),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(20)
    ]);
    kpis = {
      users: uCnt[0]?.n ?? 0,
      activeSubs: sCnt[0]?.n ?? 0,
      orders: oCnt[0]?.n ?? 0,
      revenueUsd: Number(rRow[0]?.total ?? 0).toFixed(2),
      leads: lCnt[0]?.n ?? 0,
      webhooks: wCnt[0]?.n ?? 0
    };
    recentLeads = rLeads;
    recentOrders = rOrders;
  } else {
    const g = globalThis as unknown as {
      __okshipDevData?: {
        leads: Array<{ id: string; email: string; source: string; createdAt: string }>;
        orders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: string }>;
        webhookIds: Set<string>;
      };
    };
    const dev = g.__okshipDevData;
    if (dev) {
      const devRev = dev.orders.reduce((s, o) => s + Number(o.amountUsd || 0), 0);
      kpis = {
        users: 1,
        activeSubs: dev.orders.length > 0 ? 1 : 0,
        orders: dev.orders.length,
        revenueUsd: devRev.toFixed(2),
        leads: dev.leads.length,
        webhooks: dev.webhookIds.size
      };
      recentLeads = dev.leads;
      recentOrders = dev.orders;
    }
  }\n`
      : `  const kpis = { users: 0, activeSubs: 0, orders: 0, revenueUsd: '0.00', leads: 0, webhooks: 0 };\n  const recentLeads: Array<{ id: string; email: string; source: string; createdAt: Date | string }> = [];\n  const recentOrders: Array<{ id: string; customerEmail: string | null; provider: string; amountUsd: string; status: string; createdAt: Date | string }> = [];\n`;

    files.push({
      rel: joinPosix(ctx.appRoot, 'admin/page.tsx'),
      content: `import Link from 'next/link';
import { AdminGrantCreditsForm } from '@/components/AdminGrantCreditsForm';
${adminPageAuthImports}${adminPageDbImports}
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
${adminAuthGate}${adminDataLoad}  const cards = [
    { label: 'Total Users', value: String(kpis.users) },
    { label: 'Active Pro', value: String(kpis.activeSubs) },
    { label: 'Revenue (USD)', value: '$' + kpis.revenueUsd },
    { label: 'Captured Leads', value: String(kpis.leads) }
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-5">
        <div>
          <Link href="/dashboard" className="font-mono text-xs text-[#667085] hover:text-white">← Workspace</Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">${ctx.brand} Founder Admin</h1>
        </div>
        <a
          href="/api/admin/overview?format=csv"
          className="rounded-lg border border-[#232832] px-3 py-1.5 font-mono text-xs text-white hover:border-[#10b981]"
        >
          Export Leads CSV
        </a>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">{c.label}</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-white">{c.value}</div>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-[#232832] bg-[#111419] p-5">
        <h2 className="text-sm font-semibold text-white">Grant Bonus Credits</h2>
        <AdminGrantCreditsForm />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Recent Leads ({recentLeads.length})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {recentLeads.length === 0 ? (
              <p className="text-[#667085]">No leads captured yet.</p>
            ) : (
              recentLeads.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg border border-[#232832] bg-[#0b0d10] px-3 py-2">
                  <span className="text-white">{l.email}</span>
                  <span className="font-mono text-[#667085]">{l.source}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
          <h2 className="text-sm font-semibold text-white">Recent Orders ({recentOrders.length})</h2>
          <div className="mt-3 space-y-2 text-xs">
            {recentOrders.length === 0 ? (
              <p className="text-[#667085]">No paid orders recorded yet.</p>
            ) : (
              recentOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border border-[#232832] bg-[#0b0d10] px-3 py-2">
                  <span className="text-white">{o.customerEmail ?? o.provider}</span>
                  <span className="font-mono text-[#6ee7b7]">\${o.amountUsd} · {o.status}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
`
    });
    humanActions.push(`Set ADMIN_EMAILS in .env.local / Vercel to grant access to /admin.`);
  }

  return { files, deps, devDeps, envEntries, warnings, humanActions, sitemapAdditions };
}

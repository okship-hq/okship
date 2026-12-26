import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createLocalMcpServer, createRemoteMcpServer } from '@okship/mcp';
import { createMemorySecretStore } from '@okship/core';

const tmpDirs: string[] = [];
afterEach(() => {
  while (tmpDirs.length) {
    fs.rmSync(tmpDirs.pop()!, { recursive: true, force: true });
  }
});

describe('MCP servers', () => {
  it('exposes local stdio MCP tools, resources, and prompts', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'okship-mcp-'));
    tmpDirs.push(cwd);
    const server = createLocalMcpServer({
      cwd,
      secretStore: createMemorySecretStore()
    });
    const client = new Client({ name: 'test-client', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);
    expect(names).toContain('okship_init');
    expect(names).toContain('okship_add');
    expect(names).toContain('okship_doctor');
    expect(names).toContain('okship_deploy');
    expect(names).toContain('okship_audit');
    expect(names).toContain('okship_gate_wait');
    expect(tools.find((t) => t.name === 'okship_doctor')?.annotations?.readOnlyHint).toBe(true);

    const { resources } = await client.listResources();
    expect(resources.some((r) => r.uri === 'okship://spec')).toBe(true);

    const { prompts } = await client.listPrompts();
    expect(prompts.some((p) => p.name === 'ship-my-app')).toBe(true);

    const initCall = await client.callTool({
      name: 'okship_init',
      arguments: { slug: 'mcp-app', cwd, dry_run: false }
    });
    const structured = initCall.structuredContent as { status: string; okship: string };
    expect(structured.okship).toBe('1');
    expect(structured.status).toBe('ok');

    const statusCall = await client.callTool({
      name: 'okship_status',
      arguments: { cwd: path.join(cwd, 'mcp-app') }
    });
    expect((statusCall.structuredContent as { status: string }).status).toBe('ok');

    await client.close();
    await server.close();
  });

  it('exposes remote read-only MCP tools (audit, compare, launch files) with SSRF blocking', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('https://good.example.com')) {
        if (url.endsWith('/robots.txt')) return new Response('User-agent: *\nAllow: /\nUser-agent: GPTBot\nAllow: /\n', { status: 200 });
        if (url.endsWith('/llms.txt')) return new Response('# Good\n', { status: 200 });
        if (url.endsWith('/sitemap.xml')) return new Response('<urlset/>', { status: 200 });
        if (['/privacy', '/terms', '/refund'].some((p) => url.endsWith(p))) return new Response('ok', { status: 200 });
        return new Response(
          '<!doctype html><html><head><title>Good SaaS Platform</title><meta name="description" content="A great launch-ready SaaS."/><link rel="canonical" href="https://good.example.com/"/><meta property="og:title" content="Good"/><meta property="og:image" content="https://good.example.com/og.png"/><meta name="twitter:card" content="summary_large_image"/><script type="application/ld+json">{}</script></head><body><h1>Good</h1><a href="mailto:hi@good.example.com">hi</a></body></html>',
          { status: 200, headers: { 'content-type': 'text/html', 'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff' } }
        );
      }
      if (url.startsWith('https://weak.example.com')) {
        if (url.endsWith('/')) return new Response('<html><head><title>Weak</title></head><body>hi</body></html>', { status: 200, headers: { 'content-type': 'text/html' } });
        return new Response('', { status: 404 });
      }
      return new Response('', { status: 404 });
    };

    const server = createRemoteMcpServer({ allowPrivateNetwork: true, fetchImpl: mockFetch });
    const client = new Client({ name: 'remote-test', version: '1.0.0' });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(st), client.connect(ct)]);

    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'audit_url',
      'check_ai_visibility',
      'compare_urls',
      'generate_launch_files',
      'get_spec',
      'search_docs'
    ]);

    const specRes = await client.callTool({ name: 'get_spec', arguments: {} });
    expect((specRes.structuredContent as { protocol_version: string }).protocol_version).toBe('1');

    const searchRes = await client.callTool({ name: 'search_docs', arguments: { query: 'vercel' } });
    expect(((searchRes.structuredContent as { errors: unknown[] }).errors).length).toBeGreaterThan(0);

    const genRes = await client.callTool({
      name: 'generate_launch_files',
      arguments: { brand: 'DemoApp', domain: 'demoapp.io' }
    });
    const genFiles = (genRes.structuredContent as { files: Record<string, string> }).files;
    expect(Object.keys(genFiles)).toHaveLength(7);
    expect(genFiles['public/llms.txt']).toContain('DemoApp');
    expect(genFiles['src/proxy.ts']).toContain('text/markdown');

    const cmpRes = await client.callTool({
      name: 'compare_urls',
      arguments: { url_a: 'https://weak.example.com/', url_b: 'https://good.example.com/' }
    });
    const cmp = cmpRes.structuredContent as { delta: number; gaps_where_a_trails_b: unknown[] };
    expect(cmp.delta).toBeLessThan(0);
    expect(cmp.gaps_where_a_trails_b.length).toBeGreaterThan(0);

    await client.close();
    await server.close();

    // Separate strict SSRF check (no allowPrivateNetwork)
    const strictServer = createRemoteMcpServer();
    const strictClient = new Client({ name: 'strict-test', version: '1.0.0' });
    const [sct, sst] = InMemoryTransport.createLinkedPair();
    await Promise.all([strictServer.connect(sst), strictClient.connect(sct)]);
    const ssrfRes = await strictClient.callTool({
      name: 'audit_url',
      arguments: { url: 'http://127.0.0.1:9999' }
    });
    expect(ssrfRes.isError).toBe(true);
    await strictClient.close();
    await strictServer.close();
  });
});

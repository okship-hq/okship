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

  it('exposes remote read-only MCP tools with SSRF blocking', async () => {
    const server = createRemoteMcpServer();
    const client = new Client({ name: 'remote-test', version: '1.0.0' });
    const [ct, st] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(st), client.connect(ct)]);

    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(['audit_url', 'get_spec', 'search_docs']);

    const specRes = await client.callTool({ name: 'get_spec', arguments: {} });
    expect((specRes.structuredContent as { protocol_version: string }).protocol_version).toBe('1');

    const searchRes = await client.callTool({ name: 'search_docs', arguments: { query: 'vercel' } });
    expect(((searchRes.structuredContent as { errors: unknown[] }).errors).length).toBeGreaterThan(0);

    const ssrfRes = await client.callTool({
      name: 'audit_url',
      arguments: { url: 'http://127.0.0.1:9999' }
    });
    expect(ssrfRes.isError).toBe(true);

    await client.close();
    await server.close();
  });
});

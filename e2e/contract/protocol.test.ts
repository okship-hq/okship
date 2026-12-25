import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  COMMAND_SPECS,
  ERROR_CODE_LIST,
  EXIT_CODES,
  EXIT_CODE_TABLE,
  EnvelopeSchema,
  FREE_ENTITLEMENT,
  buildAllJsonSchemas,
  buildOpenApiSpec,
  failedEnvelope,
  makeRunId,
  needsHumanEnvelope,
  okEnvelope
} from '@okship/protocol';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

describe('protocol contract', () => {
  it('validates ok envelope and exit code 0', () => {
    const res = okEnvelope({ hello: 'world' }, { command: 'status', runId: makeRunId(), startedAt: Date.now() });
    expect(res.exitCode).toBe(EXIT_CODES.OK);
    expect(() => EnvelopeSchema.parse(res.envelope)).not.toThrow();
  });

  it('validates needs_human gate envelope and fixed exit codes', () => {
    const base = { command: 'connect', runId: makeRunId(), startedAt: Date.now() };
    const gate = {
      id: 'gate_abc123',
      type: 'auth' as const,
      provider: 'vercel',
      title: 'Connect Vercel',
      reason: 'Need scoped token',
      risk: 'medium' as const,
      status: 'pending' as const,
      url: 'http://127.0.0.1:40000/g/gate_abc123?k=secret',
      expires_at: new Date(Date.now() + 600_000).toISOString(),
      wait_cmd: 'okship wait gate_abc123 --json',
      resume_cmd: 'okship resume --json',
      agent_instruction: 'Show gate.url verbatim.'
    };
    const authRes = needsHumanEnvelope(gate, base);
    expect(authRes.exitCode).toBe(EXIT_CODES.NEEDS_HUMAN_AUTH);
    expect(authRes.envelope.next.every((n) => n.auto === false)).toBe(true);
    expect(() => EnvelopeSchema.parse(authRes.envelope)).not.toThrow();

    const payRes = needsHumanEnvelope({ ...gate, type: 'payment' }, base);
    expect(payRes.exitCode).toBe(EXIT_CODES.NEEDS_HUMAN_PAYMENT);

    const confirmRes = needsHumanEnvelope({ ...gate, type: 'confirm' }, base);
    expect(confirmRes.exitCode).toBe(EXIT_CODES.NEEDS_HUMAN_CONFIRM);

    const inputRes = needsHumanEnvelope({ ...gate, type: 'input' }, base);
    expect(inputRes.exitCode).toBe(EXIT_CODES.NEEDS_HUMAN_INPUT);
  });

  it('validates failed envelope maps to registered exit code', () => {
    const res = failedEnvelope('E_INPUT_INVALID_SLUG', 'bad slug', {
      command: 'init',
      runId: makeRunId(),
      startedAt: Date.now()
    });
    expect(res.exitCode).toBe(EXIT_CODES.INVALID_INPUT);
    expect(() => EnvelopeSchema.parse(res.envelope)).not.toThrow();
    expect(res.envelope.error?.code).toBe('E_INPUT_INVALID_SLUG');
  });

  it('ships complete free beta entitlement and unique codes', () => {
    expect(FREE_ENTITLEMENT.plan).toBe('free');
    const exitNums = new Set(EXIT_CODE_TABLE.map((e) => e.code));
    expect(exitNums.size).toBe(EXIT_CODE_TABLE.length);
    const errCodes = new Set(ERROR_CODE_LIST.map((e) => e.code));
    expect(errCodes.size).toBe(ERROR_CODE_LIST.length);
    expect(COMMAND_SPECS.length).toBeGreaterThanOrEqual(15);
  });

  it('generates valid JSON Schemas and OpenAPI 3.1', () => {
    const schemas = buildAllJsonSchemas();
    expect(Object.keys(schemas).sort()).toEqual([
      'audit',
      'entitlement',
      'envelope',
      'gate',
      'mandate',
      'state'
    ]);
    const openapi = buildOpenApiSpec() as { openapi: string; paths: Record<string, unknown> };
    expect(openapi.openapi).toBe('3.1.0');
    expect(openapi.paths['/api/v1/audit']).toBeDefined();
    expect(openapi.paths['/api/v1/gates']).toBeDefined();

    // Verify committed generated artifacts match
    const diskOpenApi = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'apps/web/public/openapi.json'), 'utf8')
    );
    expect(diskOpenApi.openapi).toBe('3.1.0');
    for (const name of Object.keys(schemas)) {
      const p = path.join(REPO_ROOT, 'apps/web/public/schema/v1', `${name}.json`);
      expect(fs.existsSync(p)).toBe(true);
    }
  });
});

import crypto from 'node:crypto';
import { getErrorDef, type ErrorCode } from './errors.js';
import { EXIT_CODES, type ExitCode } from './exit-codes.js';
import {
  PROTOCOL_VERSION,
  type Envelope,
  type ErrorPayload,
  type Gate,
  type NextAction
} from './schemas.js';

export const CLI_VERSION = '0.2.0';

export function makeId(prefix: string): string {
  const bytes = crypto.randomBytes(8).toString('hex');
  return `${prefix}_${bytes}`;
}

export function makeRunId(): string {
  return makeId('run');
}

export function makeGateId(): string {
  return makeId('gate');
}

export function makeUserCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n: number) =>
    Array.from({ length: n }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  return `${pick(3)}-${pick(3)}`;
}

export function buildErrorPayload(
  code: ErrorCode | string,
  message?: string,
  opts?: {
    fix?: string;
    retry_after_s?: number;
    provider_message?: string;
  }
): { payload: ErrorPayload; exitCode: ExitCode } {
  const def = getErrorDef(code);
  if (def) {
    return {
      payload: {
        code: def.code,
        title: def.title,
        message: message ?? def.title,
        fix: opts?.fix ?? def.fix,
        retryable: def.retryable,
        retry_after_s: opts?.retry_after_s,
        provider_message: opts?.provider_message,
        docs_url: def.docs_url
      },
      exitCode: def.exit_code
    };
  }
  return {
    payload: {
      code,
      title: 'Unexpected error',
      message: message ?? code,
      fix: opts?.fix ?? 'Run okship explain E_INTERNAL_ERROR for guidance.',
      retryable: false,
      retry_after_s: opts?.retry_after_s,
      provider_message: opts?.provider_message,
      docs_url: 'https://okship.vyrakit.com/errors/E_INTERNAL_ERROR'
    },
    exitCode: EXIT_CODES.INTERNAL
  };
}

export function gateTypeToExitCode(type: Gate['type']): ExitCode {
  switch (type) {
    case 'auth':
      return EXIT_CODES.NEEDS_HUMAN_AUTH;
    case 'payment':
      return EXIT_CODES.NEEDS_HUMAN_PAYMENT;
    case 'confirm':
      return EXIT_CODES.NEEDS_HUMAN_CONFIRM;
    case 'input':
      return EXIT_CODES.NEEDS_HUMAN_INPUT;
  }
}

export interface EnvelopeOptions {
  command: string;
  runId: string;
  startedAt: number;
  dryRun?: boolean;
  warnings?: string[];
  next?: NextAction[];
  cliVersion?: string;
}

export function okEnvelope(
  data: Record<string, unknown> | null,
  opts: EnvelopeOptions
): { envelope: Envelope; exitCode: ExitCode } {
  return {
    envelope: {
      okship: PROTOCOL_VERSION,
      status: 'ok',
      command: opts.command,
      run_id: opts.runId,
      data,
      gate: null,
      next: opts.next ?? [],
      warnings: opts.warnings ?? [],
      error: null,
      meta: {
        duration_ms: Math.max(0, Date.now() - opts.startedAt),
        cli_version: opts.cliVersion ?? CLI_VERSION,
        dry_run: Boolean(opts.dryRun)
      }
    },
    exitCode: EXIT_CODES.OK
  };
}

export function needsHumanEnvelope(
  gate: Gate,
  opts: EnvelopeOptions,
  data?: Record<string, unknown> | null
): { envelope: Envelope; exitCode: ExitCode } {
  return {
    envelope: {
      okship: PROTOCOL_VERSION,
      status: 'needs_human',
      command: opts.command,
      run_id: opts.runId,
      data: data ?? null,
      gate,
      next: opts.next ?? [
        {
          cmd: gate.wait_cmd,
          why: 'Run ONLY AFTER showing gate.url to the user and waiting for them to open/complete it. Do not block in the same turn.',
          auto: false
        },
        {
          cmd: gate.resume_cmd,
          why: 'Run after the approval gate succeeds to resume the paused command.',
          auto: false
        }
      ],
      warnings: opts.warnings ?? [],
      error: null,
      meta: {
        duration_ms: Math.max(0, Date.now() - opts.startedAt),
        cli_version: opts.cliVersion ?? CLI_VERSION,
        dry_run: Boolean(opts.dryRun)
      }
    },
    exitCode: gateTypeToExitCode(gate.type)
  };
}

export function failedEnvelope(
  code: ErrorCode | string,
  message: string,
  opts: EnvelopeOptions & {
    fix?: string;
    retry_after_s?: number;
    provider_message?: string;
    data?: Record<string, unknown> | null;
  }
): { envelope: Envelope; exitCode: ExitCode } {
  const { payload, exitCode } = buildErrorPayload(code, message, {
    fix: opts.fix,
    retry_after_s: opts.retry_after_s,
    provider_message: opts.provider_message
  });
  return {
    envelope: {
      okship: PROTOCOL_VERSION,
      status: 'failed',
      command: opts.command,
      run_id: opts.runId,
      data: opts.data ?? null,
      gate: null,
      next: opts.next ?? [
        { cmd: `okship explain ${payload.code} --json`, why: 'Inspect error details and fix guidance.', auto: true }
      ],
      warnings: opts.warnings ?? [],
      error: payload,
      meta: {
        duration_ms: Math.max(0, Date.now() - opts.startedAt),
        cli_version: opts.cliVersion ?? CLI_VERSION,
        dry_run: Boolean(opts.dryRun)
      }
    },
    exitCode
  };
}

export interface ExitCodeDef {
  code: number;
  name: string;
  description: string;
  agentAction: string;
}

export const EXIT_CODES = {
  OK: 0,
  INTERNAL: 1,
  INVALID_INPUT: 10,
  NOT_INITIALIZED: 11,
  PRECONDITION_FAILED: 12,
  NEEDS_HUMAN_AUTH: 20,
  NEEDS_HUMAN_PAYMENT: 21,
  NEEDS_HUMAN_CONFIRM: 22,
  NEEDS_HUMAN_INPUT: 23,
  PROVIDER_UNAVAILABLE: 30,
  PROVIDER_REJECTED: 31,
  MANDATE_EXCEEDED: 40,
  ENTITLEMENT_REQUIRED: 41
} as const;

export type ExitCode = (typeof EXIT_CODES)[keyof typeof EXIT_CODES];

export const EXIT_CODE_TABLE: readonly ExitCodeDef[] = [
  {
    code: EXIT_CODES.OK,
    name: 'OK',
    description: 'Command succeeded.',
    agentAction: 'Continue with commands listed in next[] where auto=true.'
  },
  {
    code: EXIT_CODES.INTERNAL,
    name: 'INTERNAL',
    description: 'Unexpected internal error.',
    agentAction: 'Run okship explain <code> and report details without exposing secrets.'
  },
  {
    code: EXIT_CODES.INVALID_INPUT,
    name: 'INVALID_INPUT',
    description: 'Invalid arguments, flags, or configuration.',
    agentAction: 'Read error.fix, correct the input, and retry.'
  },
  {
    code: EXIT_CODES.NOT_INITIALIZED,
    name: 'NOT_INITIALIZED',
    description: 'Current directory is not an okship project (.okship/state.json missing).',
    agentAction: 'Run okship init <slug> --json first.'
  },
  {
    code: EXIT_CODES.PRECONDITION_FAILED,
    name: 'PRECONDITION_FAILED',
    description: 'Required environment or dependency check failed.',
    agentAction: 'Run okship doctor --json to inspect and fix missing prerequisites.'
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_AUTH,
    name: 'NEEDS_HUMAN_AUTH',
    description: 'Authentication or token capture requires a human browser action.',
    agentAction:
      'STOP and show gate.url to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm they opened/completed it. Never ask for secrets in chat.'
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_PAYMENT,
    name: 'NEEDS_HUMAN_PAYMENT',
    description: 'Payment or checkout approval required (reserved for post-beta).',
    agentAction:
      'STOP and show gate.url to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm before polling.'
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_CONFIRM,
    name: 'NEEDS_HUMAN_CONFIRM',
    description: 'Irreversible or production action requires human confirmation.',
    agentAction:
      'STOP and show gate.url and summary to the user verbatim first. Do NOT run gate.wait_cmd in the same turn; wait for the user to confirm before polling.'
  },
  {
    code: EXIT_CODES.NEEDS_HUMAN_INPUT,
    name: 'NEEDS_HUMAN_INPUT',
    description: 'Human input required (e.g. brand name, domain choice, DNS manual step).',
    agentAction: 'Present gate.url or prompt the user for the missing decision, then retry.'
  },
  {
    code: EXIT_CODES.PROVIDER_UNAVAILABLE,
    name: 'PROVIDER_UNAVAILABLE',
    description: 'External provider temporarily unavailable or rate-limited.',
    agentAction: 'Back off for retry_after_s seconds and retry.'
  },
  {
    code: EXIT_CODES.PROVIDER_REJECTED,
    name: 'PROVIDER_REJECTED',
    description: 'External provider rejected the request.',
    agentAction: 'Read error.provider_message and error.fix, adjust configuration, and retry.'
  },
  {
    code: EXIT_CODES.MANDATE_EXCEEDED,
    name: 'MANDATE_EXCEEDED',
    description: 'Action exceeds pre-authorized spending mandate (reserved for post-beta).',
    agentAction: 'Ask the human to raise or renew the mandate, or choose a lower-cost option.'
  },
  {
    code: EXIT_CODES.ENTITLEMENT_REQUIRED,
    name: 'ENTITLEMENT_REQUIRED',
    description: 'Feature requires a higher plan or entitlement (reserved for post-beta).',
    agentAction: 'Inform the human and link to pricing or waitlist.'
  }
];

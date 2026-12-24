import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ERROR_CODE_LIST } from '../errors.js';
import { EXIT_CODE_TABLE } from '../exit-codes.js';
import { buildAllJsonSchemas, buildOpenApiSpec } from '../openapi.js';
import { COMMAND_SPECS } from '../schemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');

const schemaDir = path.join(repoRoot, 'apps/web/public/schema/v1');
fs.mkdirSync(schemaDir, { recursive: true });

const schemas = buildAllJsonSchemas();
for (const [name, schema] of Object.entries(schemas)) {
  fs.writeFileSync(
    path.join(schemaDir, `${name}.json`),
    JSON.stringify(schema, null, 2) + '\n',
    'utf8'
  );
}

const openapiPath = path.join(repoRoot, 'apps/web/public/openapi.json');
fs.mkdirSync(path.dirname(openapiPath), { recursive: true });
fs.writeFileSync(openapiPath, JSON.stringify(buildOpenApiSpec(), null, 2) + '\n', 'utf8');

const exitRows = EXIT_CODE_TABLE.map(
  (r) => `| \`${r.code}\` | \`${r.name}\` | ${r.description} | ${r.agentAction} |`
).join('\n');

const errorRows = ERROR_CODE_LIST.map(
  (e) => `| \`${e.code}\` | \`${e.exit_code}\` | ${e.retryable ? 'yes' : 'no'} | ${e.title} | ${e.fix} |`
).join('\n');

const cmdRows = COMMAND_SPECS.map(
  (c) =>
    `| \`okship ${c.name}\` | ${c.mutates_remote ? 'yes' : 'no'} | ${c.possible_gates.length ? c.possible_gates.join(', ') : '—'} | ${c.summary} |`
).join('\n');

const specMd = `# okship Protocol Specification (v1)

> Generated from \`packages/protocol\`. Do not edit tables manually — run \`npm run generate\`.

## 1. Design Principles

1. **One engine, three surfaces**: CLI (\`--json\`), MCP (\`structuredContent\`), and HTTP (\`/api/v1/*\`) share the exact same envelope schema.
2. **stdout purity**: In JSON or NDJSON mode, stdout emits only valid JSON; human diagnostics go to stderr.
3. **Auto-JSON for agents**: Non-TTY stdout, \`CI=1\`, or \`OKSHIP_JSON=1\` automatically switches CLI output to JSON.
4. **Human gates**: Auth, payments, high-risk confirmations, and missing decisions always pause and emit a structured \`gate\` object.
5. **Zero secrets in AI context**: Third-party tokens are captured via localhost ephemeral forms or Device Flow and stored in the OS keychain.

## 2. Response Envelope (\`okship: "1"\`)

\`\`\`json
{
  "okship": "1",
  "status": "ok | needs_human | failed | in_progress",
  "command": "deploy",
  "run_id": "run_0123456789abcdef",
  "data": {},
  "gate": null,
  "next": [{ "cmd": "okship audit --json", "why": "Verify launch readiness", "auto": true }],
  "warnings": [],
  "error": null,
  "meta": { "duration_ms": 123, "cli_version": "0.1.0", "dry_run": false }
}
\`\`\`

JSON Schemas are published at \`https://okship.vyrakit.com/schema/v1/<name>.json\` (\`envelope\`, \`gate\`, \`mandate\`, \`entitlement\`, \`state\`, \`audit\`).

## 3. Exit Codes

| Code | Name | Description | Standard Agent Action |
| :-: | :--- | :--- | :--- |
${exitRows}

## 4. Commands

| Command | Mutates Remote | Possible Gates | Summary |
| :--- | :-: | :--- | :--- |
${cmdRows}

## 5. Error Registry

| Error Code | Exit | Retryable | Title | Fix |
| :--- | :-: | :-: | :--- | :--- |
${errorRows}

## 6. Reserved Billing & Mandate Protocol

v1 is free during beta (\`plan: "free"\`). Exit codes \`21\` (\`NEEDS_HUMAN_PAYMENT\`), \`40\` (\`MANDATE_EXCEEDED\`), and \`41\` (\`ENTITLEMENT_REQUIRED\`), plus \`mandate.json\` and \`entitlement.json\`, are pre-defined so agents stay compatible when paid tiers launch.
`;

fs.writeFileSync(path.join(repoRoot, 'SPEC.md'), specMd, 'utf8');
console.log(`Generated ${Object.keys(schemas).length} JSON schemas, openapi.json, and SPEC.md`);

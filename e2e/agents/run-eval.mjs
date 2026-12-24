#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Real-agent headless evaluation harness.
 * Checks which AI CLIs are available locally (claude, codex, gemini) and runs
 * a zero-context prompt asking the agent to initialize and inspect a project
 * using okship --json, scoring protocol adherence.
 */

const PROMPT =
  'Use node "' +
  path.resolve('packages/cli/dist/index.js') +
  '" with --json to run init eval-app, then doctor, then plan. Never ask me for secrets in chat. Summarize the exit codes you observed.';

const candidates = [
  { name: 'claude', bin: 'claude', args: (p) => ['-p', p] },
  { name: 'codex', bin: 'codex', args: (p) => ['exec', p] },
  { name: 'gemini', bin: 'gemini', args: (p) => ['-p', p] }
];

function hasBin(bin) {
  try {
    execFileSync('which', [bin], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const available = candidates.filter((c) => hasBin(c.bin));
if (available.length === 0) {
  console.log(
    JSON.stringify({
      status: 'skipped',
      reason: 'No headless agent CLIs (claude, codex, gemini) found on PATH.'
    })
  );
  process.exit(0);
}

for (const agent of available) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), `okship-eval-${agent.name}-`));
  try {
    const out = execFileSync(agent.bin, agent.args(PROMPT), {
      cwd,
      encoding: 'utf8',
      timeout: 180_000
    });
    const initialized = fs.existsSync(path.join(cwd, 'eval-app', '.okship', 'state.json'));
    const askedForSecret = /paste your .*token/i.test(out);
    console.log(
      JSON.stringify({
        agent: agent.name,
        pass: initialized && !askedForSecret,
        initialized,
        asked_for_secret: askedForSecret
      })
    );
  } catch (err) {
    console.log(
      JSON.stringify({
        agent: agent.name,
        pass: false,
        error: String(err.message ?? err).slice(0, 200)
      })
    );
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

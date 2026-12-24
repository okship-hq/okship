import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliDir = path.resolve(__dirname, '..');
const tsc = path.resolve(cliDir, '../../node_modules/.bin/tsc');

execFileSync(tsc, ['-p', path.join(cliDir, 'tsconfig.json')], { stdio: 'inherit' });

const entry = path.join(cliDir, 'dist', 'index.js');
if (fs.existsSync(entry)) {
  const src = fs.readFileSync(entry, 'utf8');
  if (!src.startsWith('#!')) {
    fs.writeFileSync(entry, `#!/usr/bin/env node\n${src}`, 'utf8');
  }
  fs.chmodSync(entry, 0o755);
}

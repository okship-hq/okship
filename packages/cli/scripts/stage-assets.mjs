import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(cliDir, '../..');
const assetsDir = path.join(cliDir, 'assets');

fs.rmSync(assetsDir, { recursive: true, force: true });
fs.mkdirSync(path.join(assetsDir, 'templates'), { recursive: true });
fs.mkdirSync(path.join(assetsDir, 'skills'), { recursive: true });

fs.cpSync(
  path.join(repoRoot, 'templates', 'next-saas'),
  path.join(assetsDir, 'templates', 'next-saas'),
  { recursive: true }
);
fs.cpSync(
  path.join(repoRoot, 'skills', 'okship'),
  path.join(assetsDir, 'skills', 'okship'),
  { recursive: true }
);
console.log('Staged templates/next-saas and skills/okship into packages/cli/assets');

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(cliDir, '../..');
const outDir = path.join(repoRoot, 'dist-release');
const pkgDir = path.join(outDir, 'pkg');
const tsup = path.join(repoRoot, 'node_modules/.bin/tsup');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(pkgDir, 'dist'), { recursive: true });
fs.mkdirSync(path.join(pkgDir, 'assets/templates'), { recursive: true });
fs.mkdirSync(path.join(pkgDir, 'assets/skills'), { recursive: true });

// 1. Ensure workspace libraries are built first
execFileSync('npm', ['run', 'build:libs'], { cwd: repoRoot, stdio: 'inherit' });

// 2. Bundle CLI entry + detached gate-daemon with internal workspace pkgs inlined (flat into dist/)
for (const entry of [
  path.join(cliDir, 'src/index.ts'),
  path.join(repoRoot, 'packages/core/src/gate-daemon.ts')
]) {
  execFileSync(
    tsup,
    [
      entry,
      '--format', 'esm',
      '--platform', 'node',
      '--target', 'node20',
      '--out-dir', path.join(pkgDir, 'dist'),
      '--no-dts',
      '--no-splitting',
      '--external', '@modelcontextprotocol/sdk',
      '--external', 'commander',
      '--external', 'zod'
    ],
    { cwd: repoRoot, stdio: 'inherit' }
  );
}

// Ensure shebang + executable bit on CLI entry
const indexPath = path.join(pkgDir, 'dist/index.js');
const indexSrc = fs.readFileSync(indexPath, 'utf8');
if (!indexSrc.startsWith('#!')) {
  fs.writeFileSync(indexPath, `#!/usr/bin/env node\n${indexSrc}`, 'utf8');
}
fs.chmodSync(indexPath, 0o755);

// Copy assets (template + SKILL.md)
fs.cpSync(
  path.join(repoRoot, 'templates/next-saas'),
  path.join(pkgDir, 'assets/templates/next-saas'),
  { recursive: true }
);
fs.cpSync(
  path.join(repoRoot, 'skills/okship'),
  path.join(pkgDir, 'assets/skills/okship'),
  { recursive: true }
);

// Copy README + LICENSE
fs.copyFileSync(path.join(repoRoot, 'README.md'), path.join(pkgDir, 'README.md'));
fs.copyFileSync(path.join(repoRoot, 'LICENSE'), path.join(pkgDir, 'LICENSE'));

// Standalone package.json (no workspace:* / internal @okship/* deps!)
const srcPkg = JSON.parse(fs.readFileSync(path.join(cliDir, 'package.json'), 'utf8'));
const standalonePkg = {
  name: srcPkg.name,
  version: srcPkg.version,
  mcpName: srcPkg.mcpName,
  description: srcPkg.description,
  type: 'module',
  license: srcPkg.license,
  repository: srcPkg.repository,
  homepage: srcPkg.homepage,
  bin: { okship: './dist/index.js' },
  files: ['dist', 'assets', 'README.md', 'LICENSE'],
  keywords: srcPkg.keywords,
  engines: srcPkg.engines,
  dependencies: {
    '@modelcontextprotocol/sdk': '^1.24.0',
    commander: '^14.0.0',
    zod: '^4.3.0'
  }
};
fs.writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify(standalonePkg, null, 2) + '\n', 'utf8');

// Pack tarball
execFileSync('npm', ['pack', '--pack-destination', outDir], { cwd: pkgDir, stdio: 'inherit' });
const tgz = path.join(outDir, `okship-${srcPkg.version}.tgz`);
const sizeKb = (fs.statSync(tgz).size / 1024).toFixed(1);
console.log(`Built standalone tarball: ${tgz} (${sizeKb} KB)`);

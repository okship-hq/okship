import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

describe('discovery manifests and hygiene', () => {
  it('validates server.json (remotes-only) and server.npm.json match CLI mcpName', () => {
    const serverJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'server.json'), 'utf8'));
    const serverNpmJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'server.npm.json'), 'utf8'));
    const cliPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'packages/cli/package.json'), 'utf8'));

    expect(serverJson.name).toBe('io.github.okship-hq/okship');
    expect(cliPkg.mcpName).toBe(serverJson.name);
    expect(cliPkg.name).toBe('okship');
    expect(serverJson.remotes[0].url).toBe('https://okship.vyrakit.com/mcp');
    expect(serverNpmJson.packages[0].identifier).toBe('okship');
    expect(serverNpmJson.remotes[0].url).toBe('https://okship.vyrakit.com/mcp');
  });

  it('validates SKILL.md YAML frontmatter and SPEC.md exist', () => {
    const skill = fs.readFileSync(path.join(REPO_ROOT, 'skills/okship/SKILL.md'), 'utf8');
    expect(skill.startsWith('---\nname: okship\n')).toBe(true);
    expect(skill).toContain('description:');
    expect(fs.existsSync(path.join(REPO_ROOT, 'SPEC.md'))).toBe(true);
  });

  it('contains zero private repo or personal identity references', () => {
    const forbidden = ['vyrakit-hq', 'enbohuang', 'huangenbo1999', 'boris-9b0d', '220.246.89.227', '8.148.78.72'];
    const skip = new Set(['node_modules', '.git', '.next', 'dist', '.data']);
    const hits: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (skip.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile() && /\.(ts|tsx|js|mjs|json|md|yml|yaml|txt)$/.test(entry.name)) {
          if (full.endsWith('manifests.test.ts')) continue;
          const text = fs.readFileSync(full, 'utf8').toLowerCase();
          for (const word of forbidden) {
            if (text.includes(word)) {
              hits.push(`${path.relative(REPO_ROOT, full)} contains "${word}"`);
            }
          }
        }
      }
    };
    walk(REPO_ROOT);
    expect(hits).toEqual([]);
  });
});

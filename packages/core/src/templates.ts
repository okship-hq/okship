import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function findAssetRoot(): string {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(__dirname, '../assets'),
    path.resolve(__dirname, '../../cli/assets'),
    path.resolve(__dirname, '../../..'),
    path.resolve(__dirname, '../../../..')
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'templates/next-saas'))) {
      return dir;
    }
  }
  return path.resolve(__dirname, '../../..');
}

export function resolveTemplateDir(templateName: string): string {
  const root = findAssetRoot();
  const dir = path.join(root, 'templates', templateName);
  if (!fs.existsSync(dir)) {
    throw new Error(`Template "${templateName}" not found at ${dir}`);
  }
  return dir;
}

export function resolveSkillDir(): string {
  const root = findAssetRoot();
  const dir = path.join(root, 'skills', 'okship');
  if (!fs.existsSync(dir)) {
    throw new Error(`Skill directory not found at ${dir}`);
  }
  return dir;
}

const TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.json',
  '.md',
  '.txt',
  '.xml',
  '.css',
  '.html',
  '.yml',
  '.yaml',
  '.env',
  '.example',
  '.gitignore'
]);

export function copyTemplateInterpolated(
  srcDir: string,
  destDir: string,
  vars: Record<string, string>
): string[] {
  const created: string[] = [];
  const walk = (from: string, to: string) => {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
      const srcPath = path.join(from, entry.name);
      const destName = entry.name === '_gitignore' ? '.gitignore' : entry.name;
      const destPath = path.join(to, destName);
      if (entry.isDirectory()) {
        walk(srcPath, destPath);
      } else if (entry.isFile()) {
        const ext = path.extname(destName);
        if (TEXT_EXTS.has(ext) || destName === '.gitignore' || destName.startsWith('.env')) {
          let content = fs.readFileSync(srcPath, 'utf8');
          for (const [k, v] of Object.entries(vars)) {
            content = content.replaceAll(`{{${k}}}`, v);
          }
          fs.writeFileSync(destPath, content, 'utf8');
        } else {
          fs.copyFileSync(srcPath, destPath);
        }
        created.push(destPath);
      }
    }
  };
  walk(srcDir, destDir);
  return created;
}

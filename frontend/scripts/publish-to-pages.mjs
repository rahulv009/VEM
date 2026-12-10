// Copies the production build (frontend/dist) to the repository root, which is what
// GitHub Pages serves at https://rahulv009.github.io/VEM/.
// Run with: npm run build:pages   (from the frontend folder)
import { cpSync, existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(frontendDir, 'dist');
const publicDir = resolve(frontendDir, 'public');
const repoRoot = resolve(frontendDir, '..');

// Repository files and folders that build output must never replace
const PROTECTED = new Set([
  '.git',
  '.github',
  '.claude',
  '.gitignore',
  '.nojekyll',
  'README.md',
  'frontend',
  'backend',
  'node_modules',
  'backup-before-vfairs-style',
]);

if (!existsSync(resolve(distDir, 'index.html'))) {
  console.error('No build found in frontend/dist. Run "npm run build" first.');
  process.exit(1);
}

// The page, its bundled assets, and the static files from frontend/public (3D models etc.)
const entries = new Set(['index.html', 'assets']);
if (existsSync(publicDir)) {
  readdirSync(publicDir)
    .filter((name) => !name.startsWith('.'))
    .forEach((name) => entries.add(name));
}

const published = [];
entries.forEach((name) => {
  if (PROTECTED.has(name)) {
    console.warn(`Skipping "${name}": that name belongs to the repository itself.`);
    return;
  }
  const from = resolve(distDir, name);
  if (!existsSync(from)) return;
  const to = resolve(repoRoot, name);
  // Replace the old copy so stale files don't pile up
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  published.push(name);
});

// Tell GitHub Pages to serve files as-is (no Jekyll processing)
writeFileSync(resolve(repoRoot, '.nojekyll'), '');

console.log(`Published ${published.join(', ')} from frontend/dist to the repository root for GitHub Pages.`);

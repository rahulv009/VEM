// Copies the production build (frontend/dist) to the repository root, which is what
// GitHub Pages serves at https://rahulv009.github.io/VEM/.
// Run with: npm run build:pages   (from the frontend folder)
import { cpSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(frontendDir, 'dist');
const repoRoot = resolve(frontendDir, '..');

if (!existsSync(resolve(distDir, 'index.html'))) {
  console.error('No build found in frontend/dist. Run "npm run build" first.');
  process.exit(1);
}

// Replace the old built assets so stale files don't pile up
rmSync(resolve(repoRoot, 'assets'), { recursive: true, force: true });
cpSync(resolve(distDir, 'assets'), resolve(repoRoot, 'assets'), { recursive: true });
cpSync(resolve(distDir, 'index.html'), resolve(repoRoot, 'index.html'));
// Tell GitHub Pages to serve files as-is (no Jekyll processing)
writeFileSync(resolve(repoRoot, '.nojekyll'), '');

console.log('Published frontend/dist to the repository root for GitHub Pages.');

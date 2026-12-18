import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { join, relative, sep } from 'node:path';

const root = process.cwd();
const skip = new Set(['node_modules', '.git', '.expo', 'dist', 'web-build', 'coverage', 'android', 'ios']);

function files(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) found.push(...files(path));
    else if (info.size < 1_000_000) found.push(path);
  }
  return found;
}

function keyAllowed(rel: string): boolean {
  if (rel.startsWith('app/api/')) return true;
  if (rel.startsWith('src/capture/')) return true;
  if (rel.endsWith('.test.ts')) return true;
  return rel === 'README.md' || rel === '.env.example' || rel === 'src/boundaries.test.ts';
}

test('the Mistral key stays on the server', () => {
  const hits: string[] = [];
  for (const path of files(root)) {
    const bytes = readFileSync(path);
    if (bytes.includes(0)) continue;
    const source = bytes.toString('utf8');
    const rel = relative(root, path).split(sep).join('/');
    const publicKey = ['EXPO', 'PUBLIC', 'MISTRAL'].join('_');
    if (source.includes(publicKey)) hits.push(`${rel} exposes the key prefix`);
    if (source.includes('MISTRAL_API_KEY') && !keyAllowed(rel)) hits.push(rel);
    const stubName = ['mistral', 'stub'].join('-');
    if (rel !== 'src/boundaries.test.ts' && source.includes(stubName)) hits.push(`${rel} keeps the stub`);
  }
  assert.deepEqual(hits, []);
});

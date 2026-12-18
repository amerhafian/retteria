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

test('the Mistral key is named only on the server and in docs', () => {
  const allowedKey = new Set([
    'app/api/mistral+api.ts',
    'README.md',
    '.env.example',
    'src/boundaries.test.ts',
  ]);
  const allowedStub = new Set([
    'app/api/mistral+api.ts',
    'src/mistral-stub.ts',
    'src/mistral-stub.test.ts',
    'src/boundaries.test.ts',
  ]);
  const hits: string[] = [];
  for (const path of files(root)) {
    const bytes = readFileSync(path);
    if (bytes.includes(0)) continue;
    const source = bytes.toString('utf8');
    const rel = relative(root, path).split(sep).join('/');
    const publicKey = ['EXPO', 'PUBLIC', 'MISTRAL'].join('_');
    if (source.includes(publicKey)) hits.push(`${rel} exposes the key prefix`);
    if (source.includes('MISTRAL_API_KEY') && !allowedKey.has(rel)) hits.push(rel);
    if (source.includes('mistral-stub') && !allowedStub.has(rel)) hits.push(`${rel} imports the stub`);
  }
  assert.deepEqual(hits, []);
});

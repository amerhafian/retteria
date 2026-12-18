import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveApiUrl } from './api-origin';

test('web stays on the page and native builds call an absolute origin', () => {
  assert.equal(resolveApiUrl('/api/backend', 'web', undefined), '/api/backend');
  assert.equal(resolveApiUrl('/api/capture/photo', 'web', 'https://de.retteria.app'), '/api/capture/photo');
  assert.equal(resolveApiUrl('/api/recipe', 'ios', 'https://de.retteria.app/'), 'https://de.retteria.app/api/recipe');
  assert.equal(resolveApiUrl('/api/backend', 'android', 'http://192.168.1.8:8081'), 'http://192.168.1.8:8081/api/backend');
  assert.throws(() => resolveApiUrl('/api/backend', 'ios', undefined), /api_origin_missing/);
  assert.throws(() => resolveApiUrl('/api/backend', 'android', '/api'), /api_origin_missing/);
});

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { collectAllPages } from './pagination';

describe('complete admin data', () => {
  test('returns every member beyond 3000', async () => {
    const source = Array.from({ length: 3674 }, (_, id) => id);
    assert.deepEqual(await collectAllPages(async (from, to) => source.slice(from, to + 1)), source);
  });
  test('returns every transaction beyond the API row limit', async () => {
    const source = Array.from({ length: 150253 }, (_, id) => id);
    assert.deepEqual(await collectAllPages(async (from, to) => source.slice(from, to + 1)), source);
  });
  test('does not silently export partial data after a failed request', async () => {
    await assert.rejects(collectAllPages(async from => {
      if (from === 1000) throw new Error('Request failed');
      return Array.from({ length: 1000 }, (_, id) => from + id);
    }), /Request failed/);
  });
});
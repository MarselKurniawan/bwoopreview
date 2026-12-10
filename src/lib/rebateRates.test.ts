import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { REBATE_RATES, computeRebate } from './rebateRates';

describe('daily rebate policy', () => {
  test('levels are 8%, 2% and 1%', () => {
    assert.deepEqual(REBATE_RATES, { A: 8, B: 2, C: 1 });
  });
  test('a Rp100.000 claimed profit pays 8000 / 2000 / 1000', () => {
    assert.equal(computeRebate('A', 100000), 8000);
    assert.equal(computeRebate('B', 100000), 2000);
    assert.equal(computeRebate('C', 100000), 1000);
  });
  test('rebates round down to whole rupiah', () => {
    assert.equal(computeRebate('A', 9999), 799);
    assert.equal(computeRebate('C', 99), 0);
  });
});

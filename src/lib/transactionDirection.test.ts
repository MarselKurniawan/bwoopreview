import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCreditTransaction } from './transactionDirection';
test('admin injected balance is money in, deducted balance is money out', () => {
  assert.equal(isCreditTransaction('admin_credit'), true);
  assert.equal(isCreditTransaction('admin_debit'), false);
});
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isQualifiedReferralPurchase, isValidTicketQuantity } from './spinTickets';

test('ticket grants accept positive whole quantities within the batch limit', () => {
  assert.equal(isValidTicketQuantity(1), true);
  assert.equal(isValidTicketQuantity(1000), true);
  for (const value of [0, -1, 1.5, 1001, NaN, Infinity]) assert.equal(isValidTicketQuantity(value), false);
});

test('referral tickets require a successful purchase of at least Rp120.000', () => {
  assert.equal(isQualifiedReferralPurchase(119999, 'success'), false);
  assert.equal(isQualifiedReferralPurchase(120000, 'pending'), false);
  assert.equal(isQualifiedReferralPurchase(120000, 'success'), true);
  for (const status of ['approved', 'completed']) assert.equal(isQualifiedReferralPurchase(120000, status), true);
});

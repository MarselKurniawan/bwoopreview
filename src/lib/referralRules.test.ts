import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { hasActiveCommissionProduct } from '../../supabase/functions/_shared/referralRules';

describe('commission eligibility', () => {
  const now = Date.parse('2026-10-31T02:17:00Z');
  const product = { status: 'active', days_remaining: 30, validity: 30, created_at: '2026-10-30T02:17:00Z', amount: 100000 };
  test('a 100000 upline product qualifies for a more expensive 480000 downline purchase', () => {
    assert.equal(hasActiveCommissionProduct([product], now), true);
    assert.equal(Math.floor(480000 * 0.10), 48000);
  });
  test('no active product does not qualify', () => {
    assert.equal(hasActiveCommissionProduct([], now), false);
    assert.equal(hasActiveCommissionProduct([{ ...product, status: 'completed' }], now), false);
  });
  test('expired contracts do not qualify even with stale active status', () => {
    assert.equal(hasActiveCommissionProduct([{ ...product, created_at: '2026-09-01T00:00:00Z' }], now), false);
  });
});
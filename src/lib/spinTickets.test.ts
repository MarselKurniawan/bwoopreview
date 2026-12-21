import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidTicketQuantity } from './spinTickets';

test('ticket grants accept positive whole quantities within the batch limit', () => {
  assert.equal(isValidTicketQuantity(1), true);
  assert.equal(isValidTicketQuantity(1000), true);
  for (const value of [0, -1, 1.5, 1001, NaN, Infinity]) assert.equal(isValidTicketQuantity(value), false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

// Opt-in live checks run against a temporary test member, never a real member.
const sessionPath = process.env.WITHDRAWAL_TEST_SESSION;
const phase = process.env.WITHDRAWAL_TEST_PHASE;
const statePath = process.env.WITHDRAWAL_TEST_STATE;
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const enabled = Boolean(sessionPath && statePath && url && key);
const accountId = process.env.WITHDRAWAL_TEST_BANK_ID ?? '94000000-0000-4000-8000-000000000002';
const legacyId = '94000000-0000-4000-8000-000000000003';
async function api(path: string, body?: object, method = 'POST', signed = true) {
  const session = JSON.parse(readFileSync(sessionPath!, 'utf8'));
  return fetch(`${url}/rest/v1/${path}`, {
    method, headers: { apikey: key!, 'Content-Type': 'application/json', ...(signed ? { Authorization: `Bearer ${session.access_token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
async function balance() {
  const session = JSON.parse(readFileSync(sessionPath!, 'utf8'));
  const response = await api(`profiles?user_id=eq.${session.user_id}&select=balance`, undefined, 'GET');
  assert.equal(response.status, 200);
  return Number((await response.json())[0].balance);
}

test('member cannot forge withdrawal amounts, spend without funds, use another account, or bypass daily limit', { skip: !enabled || phase !== 'member' }, async () => {
  const session = JSON.parse(readFileSync(sessionPath!, 'utf8'));
  const req = { _gross_amount: 50_000, _bank_account_id: accountId, _request_id: crypto.randomUUID() };
  assert.equal((await api('rpc/request_withdrawal', req, 'POST', false)).status, 401);
  for (const gross of [0, -1, 49_999, 50_000.5, 4_000_000]) {
    assert.equal((await api('rpc/request_withdrawal', { ...req, _gross_amount: gross })).status, 400);
  }
  assert.equal((await api('rpc/request_withdrawal', { ...req, _bank_account_id: crypto.randomUUID() })).status, 403);
  assert.equal(await balance(), 3_000_000);
  for (const type of ['withdraw', 'withdrawal']) {
    const forged = await api('transactions', { user_id: session.user_id, type, amount: 5_000_000, status: 'success', payment_metadata: { gross_amount: 5_600_000, net_amount: 4_009_280 } });
    assert.equal(forged.status, 403);
  }
  const responses = await Promise.all(Array.from({ length: 3 }, () => api('rpc/request_withdrawal', req)));
  const results = await Promise.all(responses.map(async r => { assert.equal(r.status, 200); return r.json(); }));
  assert.equal(new Set(results.map(r => r.transaction_id)).size, 1);
  assert.equal(results.filter(r => !r.replayed).length, 1);
  assert.equal(results[0].net_amount, 44_000);
  assert.equal(results[0].tax_fee, 6_000);
  assert.equal(await balance(), 2_950_000);
  const id = results[0].transaction_id;
  writeFileSync(statePath!, JSON.stringify({ id }));
  for (const body of [{ amount: 5_000_000 }, { status: 'success' }, { payment_metadata: { gross_amount: 5_600_000 } }, { type: 'income' }]) {
    const changed = await api(`transactions?id=eq.${id}`, body, 'PATCH');
    // Member UPDATE is denied by RLS (zero rows), or the trigger rejects it.
    assert.ok([200, 204, 403].includes(changed.status));
    const row = await api(`transactions?id=eq.${id}&select=type,status,amount,payment_metadata`, undefined, 'GET');
    const stored = (await row.json())[0];
    assert.equal(stored.type, 'withdraw'); assert.equal(stored.status, 'pending');
    assert.equal(stored.amount, 44_000); assert.equal(stored.payment_metadata.gross_amount, 50_000);
  }
  assert.equal((await api('withdrawal_reservations', { transaction_id: id, gross_amount: 5_600_000 })).status, 403);
  assert.equal((await api('rpc/admin_decide_withdrawal', { _transaction_id: id, _decision: 'rejected' })).status, 403);
  const duplicates = await Promise.all(Array.from({ length: 3 }, () => api('rpc/request_withdrawal', { ...req, _request_id: crypto.randomUUID() })));
  duplicates.forEach(r => assert.equal(r.status, 400));
  assert.equal((await api('rpc/request_withdrawal', { ...req, _gross_amount: 200_000 })).status, 403);
  assert.equal(await balance(), 2_950_000);
});

test('admin rejection refunds exact verified debit once, and cannot refund an unverified legacy withdrawal', { skip: !enabled || phase !== 'reject' }, async () => {
  const { id } = JSON.parse(readFileSync(statePath!, 'utf8'));
  assert.equal((await api(`transactions?id=eq.${id}`, { payment_metadata: { gross_amount: 5_600_000 } }, 'PATCH')).status, 403);
  assert.equal((await api(`transactions?id=eq.${id}`, { status: 'success' }, 'PATCH')).status, 403);
  const decisions = await Promise.all(Array.from({ length: 3 }, () => api('rpc/admin_decide_withdrawal', { _transaction_id: id, _decision: 'rejected' })));
  const results = await Promise.all(decisions.map(async r => { assert.equal(r.status, 200); return r.json(); }));
  assert.equal(results.filter(r => r.refunded).length, 1);
  assert.equal(results.find(r => r.refunded).refund_amount, 50_000);
  assert.equal(await balance(), 3_000_000);
  assert.equal((await api('rpc/admin_decide_withdrawal', { _transaction_id: id, _decision: 'success' })).status, 400);
  const legacy = await api('rpc/admin_decide_withdrawal', { _transaction_id: legacyId, _decision: 'rejected' });
  assert.equal(legacy.status, 400);
  assert.match((await legacy.json()).message, /hanya bisa disetujui/);
  assert.equal(await balance(), 3_000_000);
});

test('approval is idempotent and keeps the WIB daily limit after success', { skip: !enabled || phase !== 'approve' }, async () => {
  const session = JSON.parse(readFileSync(sessionPath!, 'utf8'));
  const rowsResponse = await api(`withdrawal_reservations?user_id=eq.${session.user_id}&status=eq.pending&select=transaction_id,gross_amount,net_amount,tax_fee`, undefined, 'GET');
  const rows = await rowsResponse.json();
  assert.equal(rows.length, 1); assert.equal(rows[0].gross_amount, 200_001);
  assert.equal(rows[0].tax_fee, 20_000); assert.equal(rows[0].net_amount, 180_001);
  for (let i=0;i<3;i++) {
    const r = await api('rpc/admin_decide_withdrawal', { _transaction_id: rows[0].transaction_id, _decision: 'success' });
    assert.equal(r.status, 200); assert.equal((await r.json()).refunded, false);
  }
  assert.equal(await balance(), 2_799_999);
  assert.equal((await api('rpc/admin_decide_withdrawal', { _transaction_id: rows[0].transaction_id, _decision: 'rejected' })).status, 400);
  assert.equal((await api('rpc/request_withdrawal', { _gross_amount: 50_000, _bank_account_id: accountId, _request_id: crypto.randomUUID() })).status, 400);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const token = process.env.LOVABLE_BROWSER_SUPABASE_ACCESS_TOKEN;
const session = process.env.LOVABLE_BROWSER_SUPABASE_SESSION_JSON;
const enabled = Boolean(url && key && token && session);
async function api(path: string, body?: object) {
  if (!url || !key || !token) throw new Error('Session unavailable');
  return fetch(`${url}/rest/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
test('invalid adjustment cannot add money', { skip: !enabled }, async () => {
  const uid = JSON.parse(session || '{}').user.id;
  const response = await api('rpc/admin_adjust_balance', { _user_id: uid, _amount: 0, _action: 'add', _request_id: crypto.randomUUID() });
  assert.equal(response.status, 400);
  const result = await response.json();
  assert.match(result.message, /Jumlah atau aksi tidak valid/);
});
test('member claims cannot take another members profit', { skip: !enabled }, async () => {
  const uid = JSON.parse(session || '{}').user.id;
  const list = await api(`investments?select=id&user_id=neq.${uid}&limit=1`);
  assert.equal(list.status, 200);
  const rows = await list.json();
  assert.ok(rows.length > 0);
  const response = await api('rpc/claim_investment_atomic', { _investment_id: rows[0].id });
  assert.equal(response.status, 403);
  const result = await response.json();
  assert.equal(result.message, 'forbidden');
});
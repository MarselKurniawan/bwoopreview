import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const token = process.env.LOVABLE_BROWSER_SUPABASE_ACCESS_TOKEN;
const enabled = Boolean(url && key && token);

async function request(filter: string, page = 1, authenticated = true) {
  if (!url || !key || !token) throw new Error('Authenticated integration environment unavailable');
  return fetch(`${url}/rest/v1/rpc/admin_transaction_page`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${authenticated ? token : key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_page: page, p_page_size: 50, p_filter: filter }),
  });
}

describe('live admin history', { skip: !enabled }, () => {
  test('all history remains accessible beyond 3000 with exact final-page size', async () => {
    const response = await request('all');
    assert.equal(response.status, 200);
    const first = await response.json();
    assert.ok(first.total > 3000);
    assert.equal(first.rows.length, 50);
    const lastResponse = await request('all', Math.ceil(first.total / 50));
    assert.equal(lastResponse.status, 200);
    const last = await lastResponse.json();
    assert.equal(last.rows.length, last.total - (Math.ceil(first.total / 50) - 1) * 50);
    for (let i = 1; i < first.rows.length; i++) {
      const previous = first.rows[i - 1];
      const current = first.rows[i];
      assert.ok(previous.created_at > current.created_at || (previous.created_at === current.created_at && previous.id < current.id));
    }
  });
  for (const [filter, types, statuses] of [
    ['wd_pending', ['withdraw', 'withdrawal'], ['pending']],
    ['wd_success', ['withdraw', 'withdrawal'], ['success', 'approved', 'completed']],
    ['depo_pending', ['recharge', 'deposit'], ['pending']],
    ['depo_success', ['recharge', 'deposit'], ['success', 'approved', 'completed']],
  ] as const) {
    test(`${filter} contains only its own type and status`, async () => {
      const response = await request(filter);
      assert.equal(response.status, 200);
      const data = await response.json();
      assert.ok(data.total > 0);
      assert.equal(data.rows.length, Math.min(data.total, 50));
      for (const row of data.rows) {
        assert.ok((types as readonly string[]).includes(row.type));
        assert.ok((statuses as readonly string[]).includes(row.status));
      }
    });
  }
  test('anonymous visitors cannot read admin history', async () => {
    const response = await request('all', 1, false);
    assert.equal(response.status, 401);
  });
});
import { test } from 'node:test';
import assert from 'node:assert/strict';
import postgres from 'postgres';

test('balance injection and daily claims keep ledger and balance atomic', { skip: !process.env.SUPABASE_DB_URL }, async context => {
  const connection = process.env.SUPABASE_DB_URL;
  if (!connection) return;
  const sql = postgres(connection, { max: 1, prepare: false });
  const rollback = new Error('Expected rollback after test');
  try {
    const [permissions] = await sql`select has_function_privilege(current_user,'public.admin_adjust_balance(uuid,numeric,text,uuid)','EXECUTE') as allowed`;
    if (!permissions.allowed) {
      context.skip('The database test connection cannot execute protected admin functions');
      return;
    }
    await sql.begin(async tx => {
      const [admin] = await tx`select user_id from public.user_roles where role='admin' limit 1`;
      assert.ok(admin);
      await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: admin.user_id, role: 'authenticated' })}, true)`;
      const [before] = await tx`select balance from public.profiles where user_id=${admin.user_id}`;
      const [request] = await tx`select gen_random_uuid() as id`;
      const [adjustment] = await tx`select public.admin_adjust_balance(${admin.user_id},20000,'add',${request.id}) as result`;
      assert.equal(Number(adjustment.result.balance), Number(before.balance) + 20000);
      const [replay] = await tx`select public.admin_adjust_balance(${admin.user_id},20000,'add',${request.id}) as result`;
      assert.equal(replay.result.replayed, true);
      assert.equal(Number(replay.result.balance), Number(before.balance) + 20000);
      const [entry] = await tx`select type,amount from public.transactions where id=${adjustment.result.transaction_id}`;
      assert.equal(entry.type, 'admin_credit');
      assert.equal(Number(entry.amount), 20000);
      const [inv] = await tx`insert into public.investments(user_id,product_name,amount,daily_income,total_income,validity,days_remaining,status,created_at,profit_mode) values(${admin.user_id},'Atomic claim test',50000,2000,6000,3,3,'active',now()-interval '25 hours','daily') returning id`;
      const [claim] = await tx`select public.claim_investment_atomic(${inv.id}) as result`;
      assert.equal(claim.result.claimed, true);
      assert.equal(Number(claim.result.amount), 2000);
      const [after] = await tx`select balance from public.profiles where user_id=${admin.user_id}`;
      assert.equal(Number(after.balance), Number(before.balance) + 22000);
      const [income] = await tx`select count(*)::integer as count,sum(amount) as amount from public.transactions where payment_metadata->>'investment_id'=${inv.id} and type='income'`;
      assert.equal(income.count, 1);
      assert.equal(Number(income.amount), 2000);
      const [again] = await tx`select public.claim_investment_atomic(${inv.id}) as result`;
      assert.equal(again.result.claimed, false);
      assert.equal(again.result.reason, 'not_due');
      const [other] = await tx`select user_id from public.profiles where user_id<>${admin.user_id} limit 1`;
      const [foreign] = await tx`insert into public.investments(user_id,product_name,amount,daily_income,total_income,validity,days_remaining,status,created_at) values(${other.user_id},'Ownership test',50000,2000,6000,3,3,'active',now()-interval '25 hours') returning id`;
      await tx.savepoint(async sp => {
        await assert.rejects(sp`select public.claim_investment_atomic(${foreign.id})`, /forbidden/);
        throw rollback;
      }).catch(error => { if (error !== rollback) throw error; });
      throw rollback;
    });
  } catch (error) { if (error !== rollback) throw error; }
  finally { await sql.end(); }
});
-- Rollback-only integration test for MitePay deposit confirmation.
BEGIN;
DO $$
DECLARE
  member_id uuid;
  transaction_id uuid := gen_random_uuid();
  balance_before numeric;
  recharge_before numeric;
  balance_after numeric;
  recharge_after numeric;
  first_result jsonb;
  replay_result jsonb;
BEGIN
  SELECT user_id, balance, total_recharge
  INTO member_id, balance_before, recharge_before
  FROM public.profiles
  ORDER BY created_at
  LIMIT 1;

  IF member_id IS NULL THEN
    RAISE EXCEPTION 'A member profile is required for this test';
  END IF;

  INSERT INTO public.transactions (
    id, user_id, type, amount, status, description,
    payment_method, payment_reference, payment_metadata
  ) VALUES (
    transaction_id, member_id, 'recharge', 50000, 'pending', 'MitePay atomic credit test',
    'MITEPAY_QRIS', 'TEST-ATOMIC-MITEPAY',
    jsonb_build_object('credit_amount', 50000, 'total_bayar', 50350)
  );

  first_result := public.confirm_mitepay_deposit(transaction_id, 50350, 'integration_test');

  IF NOT (first_result->>'credited')::boolean OR (first_result->>'amount')::numeric <> 50000 THEN
    RAISE EXCEPTION 'First confirmation must credit exactly 50000: %', first_result;
  END IF;

  SELECT balance, total_recharge INTO balance_after, recharge_after
  FROM public.profiles WHERE user_id = member_id;

  IF balance_after <> balance_before + 50000 THEN
    RAISE EXCEPTION 'Balance must increase exactly once';
  END IF;

  IF recharge_after <> recharge_before + 50000 THEN
    RAISE EXCEPTION 'Total recharge must increase exactly once';
  END IF;

  replay_result := public.confirm_mitepay_deposit(transaction_id, 50350, 'integration_test_replay');

  IF (replay_result->>'credited')::boolean OR (replay_result->>'amount')::numeric <> 0 THEN
    RAISE EXCEPTION 'Replay must not credit again: %', replay_result;
  END IF;

  SELECT balance, total_recharge INTO balance_after, recharge_after
  FROM public.profiles WHERE user_id = member_id;

  IF balance_after <> balance_before + 50000 OR recharge_after <> recharge_before + 50000 THEN
    RAISE EXCEPTION 'Replay changed member totals';
  END IF;
END $$;
ROLLBACK;

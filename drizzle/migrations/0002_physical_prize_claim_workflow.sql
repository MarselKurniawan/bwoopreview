CREATE OR REPLACE FUNCTION public.spin_lucky_wheel(_ticket_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.spin_tickets%ROWTYPE;
  v_reward public.spin_rewards%ROWTYPE;
  v_total numeric;
  v_pick double precision;
  v_is_physical boolean;
  v_amount numeric;
  v_transaction_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_ticket
  FROM public.spin_tickets
  WHERE id = _ticket_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND OR v_ticket.is_used THEN
    RAISE EXCEPTION 'Tiket tidak tersedia';
  END IF;

  SELECT sum(weight) INTO v_total
  FROM public.spin_rewards
  WHERE is_active AND weight > 0 AND amount >= 0;

  IF COALESCE(v_total, 0) <= 0 THEN
    RAISE EXCEPTION 'Hadiah belum tersedia';
  END IF;

  v_pick := random() * v_total;
  SELECT r.* INTO v_reward
  FROM public.spin_rewards r
  JOIN (
    SELECT id, sum(weight) OVER (ORDER BY sort_order, id) AS cumulative
    FROM public.spin_rewards
    WHERE is_active AND weight > 0 AND amount >= 0
  ) w ON w.id = r.id
  WHERE w.cumulative > v_pick
  ORDER BY r.sort_order, r.id
  LIMIT 1;

  IF v_reward.id IS NULL THEN
    RAISE EXCEPTION 'Hadiah belum tersedia';
  END IF;

  v_is_physical := COALESCE(v_reward.is_physical, false);
  v_amount := CASE WHEN v_is_physical THEN 0 ELSE v_reward.amount END;

  UPDATE public.spin_tickets
  SET is_used = true, used_at = now(), reward_amount = v_amount
  WHERE id = v_ticket.id;

  IF v_is_physical THEN
    PERFORM 1 FROM public.profiles WHERE user_id = v_uid;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Profil tidak ditemukan';
    END IF;
  ELSE
    UPDATE public.profiles
    SET balance = COALESCE(balance, 0) + v_amount,
        total_income = COALESCE(total_income, 0) + v_amount
    WHERE user_id = v_uid;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Profil tidak ditemukan';
    END IF;
  END IF;

  INSERT INTO public.transactions (
    user_id, type, amount, status, description, payment_metadata
  ) VALUES (
    v_uid,
    'spin_reward',
    v_amount,
    CASE WHEN v_is_physical THEN 'pending' ELSE 'success' END,
    CASE
      WHEN v_is_physical THEN 'Hadiah fisik: ' || v_reward.label || ' · menunggu klaim'
      ELSE 'Hadiah saldo Rp ' || v_amount::text || ' · sudah masuk'
    END,
    jsonb_build_object(
      'ticket_id', v_ticket.id,
      'reward_id', v_reward.id,
      'reward_type', CASE WHEN v_is_physical THEN 'physical' ELSE 'balance' END,
      'reward_label', v_reward.label,
      'image_url', v_reward.image_url,
      'claim_status', CASE WHEN v_is_physical THEN 'pending' ELSE 'credited' END
    )
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'transaction_id', v_transaction_id,
    'reward_id', v_reward.id,
    'label', v_reward.label,
    'amount', v_amount,
    'is_physical', v_is_physical,
    'claim_status', CASE WHEN v_is_physical THEN 'pending' ELSE 'credited' END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_claim_physical_prize(_transaction_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_transaction public.transactions%ROWTYPE;
BEGIN
  IF v_admin_id IS NULL OR NOT public.has_role(v_admin_id, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_transaction
  FROM public.transactions
  WHERE id = _transaction_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Riwayat hadiah tidak ditemukan';
  END IF;

  IF v_transaction.type <> 'spin_reward'
     OR COALESCE(v_transaction.payment_metadata->>'reward_type', '') <> 'physical' THEN
    RAISE EXCEPTION 'Transaksi ini bukan klaim hadiah fisik';
  END IF;

  IF v_transaction.status = 'success'
     AND v_transaction.payment_metadata->>'claim_status' = 'claimed' THEN
    RETURN jsonb_build_object('success', true, 'already_claimed', true, 'transaction_id', v_transaction.id);
  END IF;

  IF v_transaction.status <> 'pending'
     OR COALESCE(v_transaction.payment_metadata->>'claim_status', '') <> 'pending' THEN
    RAISE EXCEPTION 'Klaim hadiah tidak dapat diproses';
  END IF;

  UPDATE public.transactions
  SET status = 'success',
      description = 'Hadiah fisik: ' || COALESCE(v_transaction.payment_metadata->>'reward_label', 'Hadiah BWOO') || ' · sudah diklaim',
      payment_metadata = COALESCE(v_transaction.payment_metadata, '{}'::jsonb) || jsonb_build_object(
        'claim_status', 'claimed',
        'claimed_at', now(),
        'claimed_by', v_admin_id
      )
  WHERE id = v_transaction.id;

  RETURN jsonb_build_object('success', true, 'already_claimed', false, 'transaction_id', v_transaction.id);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_claim_physical_prize(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_claim_physical_prize(uuid) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS transactions_spin_reward_history_idx
ON public.transactions (created_at DESC, id DESC)
WHERE type = 'spin_reward';
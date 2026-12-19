CREATE OR REPLACE FUNCTION public.confirm_mitepay_deposit(
  _transaction_id uuid,
  _paid_amount numeric,
  _source text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tx public.transactions%ROWTYPE;
  v_credit numeric;
  v_balance numeric;
BEGIN
  SELECT * INTO v_tx
  FROM public.transactions
  WHERE id = _transaction_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan';
  END IF;

  IF v_tx.payment_method <> 'MITEPAY_QRIS' OR v_tx.type NOT IN ('recharge', 'deposit') THEN
    RAISE EXCEPTION 'Transaksi bukan deposit MitePay';
  END IF;

  IF v_tx.status <> 'pending' THEN
    RETURN jsonb_build_object(
      'credited', false,
      'amount', 0,
      'status', v_tx.status
    );
  END IF;

  v_credit := COALESCE(
    NULLIF(v_tx.payment_metadata->>'credit_amount', '')::numeric,
    v_tx.amount
  );

  IF v_credit IS NULL OR v_credit <= 0 THEN
    RAISE EXCEPTION 'Nominal deposit tidak valid';
  END IF;

  UPDATE public.profiles
  SET balance = COALESCE(balance, 0) + v_credit,
      updated_at = now()
  WHERE user_id = v_tx.user_id
  RETURNING balance INTO v_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profil member tidak ditemukan';
  END IF;

  UPDATE public.transactions
  SET status = 'success',
      payment_metadata = COALESCE(payment_metadata, '{}'::jsonb) || jsonb_build_object(
        'paid_amount', GREATEST(COALESCE(_paid_amount, 0), 0),
        'confirmed_by', COALESCE(NULLIF(_source, ''), 'mitepay'),
        'confirmed_at', now()
      )
  WHERE id = v_tx.id;

  RETURN jsonb_build_object(
    'credited', true,
    'amount', v_credit,
    'balance', v_balance,
    'status', 'success'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_mitepay_deposit(uuid, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_mitepay_deposit(uuid, numeric, text) TO service_role;
-- Run against a test database, or inside this rollback-only transaction.
BEGIN;
DO $$
DECLARE
  owner_id uuid;
  member_id uuid;
  baseline integer;
  actual integer;
  investment_id uuid;
BEGIN
  SELECT owner.user_id, member.user_id INTO owner_id, member_id
  FROM public.profiles member
  JOIN public.profiles owner ON owner.referral_code = member.referred_by
  WHERE member.user_id <> owner.user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.investments i
      WHERE i.user_id = member.user_id
        AND COALESCE(i.amount, 0) >= 120000
        AND public.is_vip_product_active(i.status, i.days_remaining, i.created_at, i.validity)
    )
  LIMIT 1;

  IF member_id IS NULL THEN
    RAISE EXCEPTION 'No referral pair without an eligible product for test';
  END IF;

  baseline := (public.vip_team_counts(owner_id)->>'total')::integer;

  INSERT INTO public.investments (
    user_id, product_name, amount, daily_income, total_income,
    validity, days_remaining, status, created_at, term_type, profit_mode
  ) VALUES (
    member_id, 'VIP threshold test', 119999, 0, 0,
    30, 30, 'active', now() - interval '1 day', 'long', 'daily'
  ) RETURNING id INTO investment_id;

  actual := (public.vip_team_counts(owner_id)->>'total')::integer;
  IF actual <> baseline THEN
    RAISE EXCEPTION 'Active purchase below 120000 must not count toward VIP';
  END IF;

  UPDATE public.investments SET amount = 120000 WHERE id = investment_id;
  actual := (public.vip_team_counts(owner_id)->>'total')::integer;
  IF actual <> baseline + 1 THEN
    RAISE EXCEPTION 'Active purchase of exactly 120000 must count once toward VIP';
  END IF;

  INSERT INTO public.investments (
    user_id, product_name, amount, daily_income, total_income,
    validity, days_remaining, status, created_at, term_type, profit_mode
  ) VALUES (
    member_id, 'VIP duplicate member test', 240000, 0, 0,
    30, 30, 'active', now() - interval '1 day', 'long', 'daily'
  );

  actual := (public.vip_team_counts(owner_id)->>'total')::integer;
  IF actual <> baseline + 1 THEN
    RAISE EXCEPTION 'Multiple qualifying products must still count one member';
  END IF;

  UPDATE public.investments
  SET created_at = now() - interval '31 days'
  WHERE user_id = member_id
    AND product_name IN ('VIP threshold test', 'VIP duplicate member test');

  actual := (public.vip_team_counts(owner_id)->>'total')::integer;
  IF actual <> baseline THEN
    RAISE EXCEPTION 'Expired products must immediately stop counting toward VIP';
  END IF;
END $$;
ROLLBACK;

CREATE OR REPLACE FUNCTION public.vip_team_counts(_user_id uuid)
RETURNS jsonb
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
WITH RECURSIVE team AS (
  SELECT p.user_id, p.referral_code, 1 AS depth, ARRAY[_user_id, p.user_id] AS visited
  FROM public.profiles p
  JOIN public.profiles owner ON owner.user_id = _user_id
  WHERE NULLIF(BTRIM(p.referred_by), '') = NULLIF(BTRIM(owner.referral_code), '')
    AND p.user_id <> _user_id
  UNION ALL
  SELECT p.user_id, p.referral_code, t.depth + 1, t.visited || p.user_id
  FROM public.profiles p
  JOIN team t ON NULLIF(BTRIM(p.referred_by), '') = NULLIF(BTRIM(t.referral_code), '')
  WHERE t.depth < 3
    AND NOT p.user_id = ANY(t.visited)
), eligible AS (
  SELECT t.user_id, MIN(t.depth) AS depth
  FROM team t
  WHERE EXISTS (
    SELECT 1
    FROM public.investments i
    WHERE i.user_id = t.user_id
      AND COALESCE(i.amount, 0) >= 120000
      AND public.is_vip_product_active(i.status, i.days_remaining, i.created_at, i.validity)
  )
  GROUP BY t.user_id
)
SELECT jsonb_build_object(
  'A', COUNT(*) FILTER (WHERE depth = 1),
  'B', COUNT(*) FILTER (WHERE depth = 2),
  'C', COUNT(*) FILTER (WHERE depth = 3),
  'total', COUNT(*)
)
FROM eligible;
$$;

CREATE OR REPLACE FUNCTION public.grant_spin_if_qualified(_downline_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref text;
  v_upline uuid;
BEGIN
  -- Serialize awards for the same invitee, including simultaneous purchases.
  PERFORM pg_advisory_xact_lock(hashtextextended(_downline_user_id::text, 31));

  SELECT referred_by INTO v_ref
  FROM public.profiles
  WHERE user_id = _downline_user_id;

  IF COALESCE(v_ref, '') = '' THEN
    RETURN;
  END IF;

  SELECT user_id INTO v_upline
  FROM public.profiles
  WHERE referral_code = v_ref
  LIMIT 1;

  IF v_upline IS NULL OR v_upline = _downline_user_id THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.transactions
    WHERE user_id = _downline_user_id
      AND type = 'invest'
      AND status IN ('success', 'approved', 'completed')
      AND COALESCE(amount, 0) >= 120000
  ) THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.spin_tickets
    WHERE user_id = v_upline
      AND source = 'referral'
      AND source_user_id = _downline_user_id
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.spin_tickets (user_id, source, source_user_id)
  VALUES (v_upline, 'referral', _downline_user_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_spin_on_deposit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.type = 'invest'
    AND NEW.status IN ('success', 'approved', 'completed')
    AND COALESCE(NEW.amount, 0) >= 120000
  THEN
    PERFORM public.grant_spin_if_qualified(NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$;

WITH recalculated AS (
  SELECT user_id, public.compute_vip_level(user_id) AS new_level
  FROM public.profiles
)
UPDATE public.profiles p
SET vip_level = r.new_level
FROM recalculated r
WHERE p.user_id = r.user_id
  AND p.vip_level IS DISTINCT FROM r.new_level;
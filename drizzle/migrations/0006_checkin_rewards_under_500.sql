CREATE OR REPLACE FUNCTION public.random_checkin_reward() RETURNS integer LANGUAGE sql VOLATILE SET search_path = public AS $$ SELECT 100 + floor(random() * 400)::integer $$;
REVOKE ALL ON FUNCTION public.random_checkin_reward() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.random_checkin_reward() TO service_role;
ALTER TABLE public.daily_checkins ADD CONSTRAINT checkin_reward_under_500 CHECK (reward_amount >= 100 AND reward_amount < 500) NOT VALID;
CREATE OR REPLACE FUNCTION public.claim_daily_checkin() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  member_id uuid := auth.uid();
  local_today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  reward integer;
BEGIN
  IF member_id IS NULL THEN RAISE EXCEPTION 'Silakan masuk untuk check-in.'; END IF;
  PERFORM 1 FROM public.profiles WHERE user_id = member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profil akun tidak ditemukan.'; END IF;
  IF EXISTS (SELECT 1 FROM public.daily_checkins WHERE user_id = member_id AND checked_in_at >= (local_today::timestamp AT TIME ZONE 'Asia/Jakarta') AND checked_in_at < ((local_today + 1)::timestamp AT TIME ZONE 'Asia/Jakarta')) THEN
    RAISE EXCEPTION 'Check-in hari ini sudah selesai. Kembali lagi besok.';
  END IF;
  reward := public.random_checkin_reward();
  INSERT INTO public.daily_checkins(user_id, day_number, reward_amount) VALUES (member_id, extract(isodow FROM local_today)::integer, reward);
  UPDATE public.profiles SET balance = coalesce(balance, 0) + reward WHERE user_id = member_id;
  INSERT INTO public.transactions(user_id, type, amount, status, description) VALUES (member_id, 'checkin', reward, 'success', 'Bonus check-in harian');
  RETURN jsonb_build_object('reward_amount', reward);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_daily_checkin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin() TO authenticated;

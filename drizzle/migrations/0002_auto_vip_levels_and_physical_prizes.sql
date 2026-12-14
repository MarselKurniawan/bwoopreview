ALTER TABLE public.spin_rewards ADD COLUMN IF NOT EXISTS image_url text, ADD COLUMN IF NOT EXISTS is_physical boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.compute_vip_level(_user_id uuid, _recharge numeric DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text; v_rech numeric; v_count integer; v_level integer;
BEGIN
  SELECT referral_code, coalesce(_recharge, total_recharge, 0) INTO v_code, v_rech FROM profiles WHERE user_id = _user_id;
  IF coalesce(v_code,'') = '' THEN v_count := 0; ELSE
    WITH a AS (SELECT referral_code FROM profiles WHERE btrim(coalesce(referred_by,'')) = v_code),
         b AS (SELECT referral_code FROM profiles WHERE btrim(coalesce(referred_by,'')) IN (SELECT referral_code FROM a WHERE coalesce(referral_code,'')<>'')),
         c AS (SELECT 1 FROM profiles WHERE btrim(coalesce(referred_by,'')) IN (SELECT referral_code FROM b WHERE coalesce(referral_code,'')<>''))
    SELECT (SELECT count(*) FROM a)+(SELECT count(*) FROM b)+(SELECT count(*) FROM c) INTO v_count;
  END IF;
  SELECT max(vip_level) INTO v_level FROM vip_settings
   WHERE (required_members > 0 OR required_deposit > 0) AND v_count >= required_members AND v_rech >= required_deposit;
  RETURN coalesce(v_level, 0);
END $$;

CREATE OR REPLACE FUNCTION public.vip_on_recharge_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(NEW.total_recharge,0) IS DISTINCT FROM coalesce(OLD.total_recharge,0) THEN
    NEW.vip_level := greatest(coalesce(NEW.vip_level,0), public.compute_vip_level(NEW.user_id, NEW.total_recharge));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_vip_on_recharge ON public.profiles;
CREATE TRIGGER trg_vip_on_recharge BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.vip_on_recharge_change();

CREATE OR REPLACE FUNCTION public.vip_on_new_member() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text := btrim(coalesce(NEW.referred_by,'')); v_uid uuid; i integer;
BEGIN
  FOR i IN 1..3 LOOP
    EXIT WHEN v_code = '';
    SELECT user_id, btrim(coalesce(referred_by,'')) INTO v_uid, v_code FROM profiles WHERE referral_code = v_code LIMIT 1;
    EXIT WHEN v_uid IS NULL OR v_uid = NEW.user_id;
    UPDATE profiles SET vip_level = greatest(coalesce(vip_level,0), public.compute_vip_level(v_uid)) WHERE user_id = v_uid;
  END LOOP;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_vip_on_new_member ON public.profiles;
CREATE TRIGGER trg_vip_on_new_member AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.vip_on_new_member();

CREATE OR REPLACE FUNCTION public.sync_my_vip_level() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  UPDATE profiles SET vip_level = greatest(coalesce(vip_level,0), public.compute_vip_level(user_id)) WHERE user_id = auth.uid() RETURNING vip_level INTO v;
  RETURN coalesce(v,0);
END $$;

CREATE OR REPLACE FUNCTION public.admin_sync_all_vip_levels() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
  WITH upd AS (
    UPDATE profiles p SET vip_level = x.lvl FROM (SELECT user_id, public.compute_vip_level(user_id) AS lvl FROM profiles) x
    WHERE p.user_id = x.user_id AND x.lvl > coalesce(p.vip_level,0) RETURNING 1)
  SELECT count(*) INTO n FROM upd;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.compute_vip_level(uuid, numeric) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_my_vip_level() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sync_my_vip_level() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_sync_all_vip_levels() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_sync_all_vip_levels() TO authenticated;

INSERT INTO public.vip_settings (vip_level, title, required_members, required_deposit) VALUES
 (0,'Pemula',0,0),(1,'Asisten Magang',0,0),(2,'Kepala Pemasaran',0,0),(3,'Asisten Manager',0,0),(4,'Supervisor',0,0),(5,'Manager',0,0)
ON CONFLICT (vip_level) DO NOTHING;
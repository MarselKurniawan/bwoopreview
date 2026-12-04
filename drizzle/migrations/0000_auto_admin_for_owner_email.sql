CREATE OR REPLACE FUNCTION public.grant_owner_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF lower(NEW.email) = '083842742923@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.user_id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.grant_owner_admin() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS trg_grant_owner_admin ON public.profiles;
CREATE TRIGGER trg_grant_owner_admin AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.grant_owner_admin();
INSERT INTO public.user_roles (user_id, role) SELECT user_id, 'admin' FROM public.profiles WHERE lower(email)='083842742923@gmail.com' ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION public.grant_owner_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(coalesce(NEW.email,'')) IN ('083842742923@gmail.com','083842742923@wa.investpro.id')
     OR regexp_replace(coalesce(NEW.phone,''),'[^0-9]','','g') IN ('083842742923','6283842742923') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.user_id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

DELETE FROM public.profiles p
WHERE p.id = 'd5b58623-8ce2-45cd-a1db-4af249ed279f'
  AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.id OR u.id = p.user_id);
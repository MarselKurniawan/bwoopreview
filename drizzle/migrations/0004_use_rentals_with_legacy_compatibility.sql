CREATE TABLE public.rentals (LIKE public.investments INCLUDING ALL);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rentals TO authenticated, anon;
GRANT ALL ON public.rentals TO service_role;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals ADD CONSTRAINT rentals_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;
DO $migration$
DECLARE r record; stmt text;
BEGIN
  FOR r IN SELECT * FROM pg_policies WHERE schemaname='public' AND tablename='investments' LOOP
    stmt := format('CREATE POLICY %I ON public.rentals AS %s FOR %s TO %s', replace(r.policyname,'investments','rentals'), r.permissive, r.cmd, array_to_string(r.roles,','));
    IF r.qual IS NOT NULL THEN stmt := stmt || ' USING (' || r.qual || ')'; END IF;
    IF r.with_check IS NOT NULL THEN stmt := stmt || ' WITH CHECK (' || r.with_check || ')'; END IF;
    EXECUTE stmt;
  END LOOP;
END $migration$;
INSERT INTO public.rentals SELECT * FROM public.investments;
DO $migration$
DECLARE r record;
BEGIN
  FOR r IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind='f' AND p.prosrc ~ '\minvestments\M' LOOP
    EXECUTE regexp_replace(pg_get_functiondef(r.oid),'\minvestments\M','rentals','g');
  END LOOP;
  FOR r IN SELECT t.oid,t.tgname FROM pg_trigger t WHERE t.tgrelid='public.investments'::regclass AND NOT t.tgisinternal LOOP
    EXECUTE replace(replace(pg_get_triggerdef(r.oid),'ON public.investments','ON public.rentals'), 'TRIGGER ' || r.tgname || ' ', 'TRIGGER ' || replace(r.tgname,'investment','rental') || ' ');
    EXECUTE format('ALTER TABLE public.investments DISABLE TRIGGER %I',r.tgname);
  END LOOP;
END $migration$;
CREATE FUNCTION public.sync_rental_compatibility() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $function$
DECLARE target_name text; assignments text;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  target_name := CASE WHEN TG_TABLE_NAME='rentals' THEN 'investments' ELSE 'rentals' END;
  IF TG_OP='DELETE' THEN
    EXECUTE format('DELETE FROM public.%I WHERE id=$1',target_name) USING OLD.id;
    RETURN OLD;
  END IF;
  SELECT string_agg(format('%I=EXCLUDED.%I',attname,attname),', ' ORDER BY attnum) INTO assignments FROM pg_attribute WHERE attrelid='public.rentals'::regclass AND attnum>0 AND NOT attisdropped AND attname<>'id';
  EXECUTE format('INSERT INTO public.%I SELECT ($1).* ON CONFLICT (id) DO UPDATE SET %s',target_name,assignments) USING NEW;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.sync_rental_compatibility() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER zzzz_sync_rental_compatibility AFTER INSERT OR UPDATE OR DELETE ON public.rentals FOR EACH ROW EXECUTE FUNCTION public.sync_rental_compatibility();
CREATE TRIGGER zzzz_sync_rental_compatibility AFTER INSERT OR UPDATE OR DELETE ON public.investments FOR EACH ROW EXECUTE FUNCTION public.sync_rental_compatibility();
COMMENT ON TABLE public.investments IS 'DEPRECATED: replaced by public.rentals. Temporary synchronized compatibility for previously published clients; do not use for new application code.';
COMMENT ON TABLE public.rentals IS 'Canonical member product rental records. Legacy public.investments is synchronized for deployment compatibility.';
NOTIFY pgrst, 'reload schema';
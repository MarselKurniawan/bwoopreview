-- Rollback-only regression check: canonical rental data and legacy rollout compatibility.
BEGIN;
DO $$
DECLARE
  owner_id uuid;
  rental_id uuid;
  legacy_id uuid;
  before_balance numeric;
  result jsonb;
BEGIN
  SELECT p.user_id INTO owner_id FROM public.profiles p
  JOIN public.user_roles r ON r.user_id=p.user_id AND r.role='admin' LIMIT 1;
  IF owner_id IS NULL THEN RAISE EXCEPTION 'Admin profile required for regression check'; END IF;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'role','authenticated')::text,true);
  SELECT coalesce(balance,0) INTO before_balance FROM public.profiles WHERE user_id=owner_id;
  INSERT INTO public.rentals(user_id,product_name,amount,daily_income,total_income,validity,days_remaining,status,created_at)
  VALUES(owner_id,'Rental migration regression',120000,1000,3000,3,3,'active',now()-interval '25 hours') RETURNING id INTO rental_id;
  IF NOT EXISTS(SELECT 1 FROM public.investments WHERE id=rental_id) THEN RAISE EXCEPTION 'Canonical insert must synchronize legacy client'; END IF;
  result:=public.claim_investment_atomic(rental_id);
  IF result->>'claimed'<>'true' OR (result->>'amount')::numeric<>1000 THEN RAISE EXCEPTION 'Atomic profit must use canonical rental'; END IF;
  IF (SELECT balance FROM public.profiles WHERE user_id=owner_id)<>before_balance+1000 THEN RAISE EXCEPTION 'Profit credited incorrectly'; END IF;
  IF (SELECT count(*) FROM public.transactions WHERE type='income' AND payment_metadata->>'investment_id'=rental_id::text)<>1 THEN RAISE EXCEPTION 'Profit ledger duplicated'; END IF;
  result:=public.claim_investment_atomic(rental_id);
  IF result->>'claimed'<>'false' THEN RAISE EXCEPTION 'Repeated claim must not pay twice'; END IF;
  IF EXISTS(SELECT 1 FROM public.rentals a JOIN public.investments b USING(id) WHERE a.id=rental_id AND to_jsonb(a)<>to_jsonb(b)) THEN RAISE EXCEPTION 'Claim state must stay synchronized'; END IF;
  INSERT INTO public.investments(user_id,product_name,amount,daily_income,total_income,validity,days_remaining,status)
  VALUES(owner_id,'Legacy client regression',120000,0,0,3,3,'active') RETURNING id INTO legacy_id;
  IF NOT EXISTS(SELECT 1 FROM public.rentals WHERE id=legacy_id) THEN RAISE EXCEPTION 'Published legacy insert must reach canonical table'; END IF;
  UPDATE public.investments SET days_remaining=2 WHERE id=legacy_id;
  IF (SELECT days_remaining FROM public.rentals WHERE id=legacy_id)<>2 THEN RAISE EXCEPTION 'Legacy update must reach canonical table'; END IF;
  result:=public.admin_delete_investment(legacy_id);
  IF EXISTS(SELECT 1 FROM public.investments WHERE id=legacy_id) OR EXISTS(SELECT 1 FROM public.rentals WHERE id=legacy_id) THEN RAISE EXCEPTION 'Admin delete must remove both compatibility copies'; END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.rentals'::regclass) THEN RAISE EXCEPTION 'Rental RLS required'; END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='rentals')<>4 THEN RAISE EXCEPTION 'Rental access policies must be preserved'; END IF;
  IF has_function_privilege('anon','public.sync_rental_compatibility()','EXECUTE') OR has_function_privilege('authenticated','public.sync_rental_compatibility()','EXECUTE') THEN RAISE EXCEPTION 'Compatibility function must not be directly callable'; END IF;
END $$;
ROLLBACK;

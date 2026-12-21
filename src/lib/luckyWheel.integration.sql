-- Rollback-only regression: automatic grants are off; admin grants remain idempotent.
BEGIN;
DO $$
DECLARE
  admin_id uuid;
  member_id uuid;
  before_count integer;
  request_id uuid := gen_random_uuid();
  result jsonb;
BEGIN
  SELECT p.user_id INTO admin_id FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.user_id AND r.role='admin' LIMIT 1;
  SELECT p.user_id INTO member_id FROM public.profiles p JOIN public.profiles owner ON owner.referral_code=p.referred_by WHERE p.user_id<>owner.user_id LIMIT 1;
  IF admin_id IS NULL OR member_id IS NULL THEN RAISE EXCEPTION 'Admin and referral pair required'; END IF;
  SELECT count(*) INTO before_count FROM public.spin_tickets;
  INSERT INTO public.transactions(user_id,type,amount,status) VALUES(member_id,'invest',120000,'pending');
  INSERT INTO public.transactions(user_id,type,amount,status) VALUES(member_id,'invest',120000,'success');
  INSERT INTO public.transactions(user_id,type,amount,status) VALUES(member_id,'invest',480000,'completed');
  INSERT INTO public.transactions(user_id,type,amount,status) VALUES(member_id,'recharge',120000,'success');
  PERFORM public.grant_spin_if_qualified(member_id);
  IF (SELECT count(*) FROM public.spin_tickets)<>before_count THEN RAISE EXCEPTION 'Purchases and legacy calls must not award tickets'; END IF;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',member_id,'role','authenticated')::text,true);
  IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=member_id AND role='admin') THEN
    BEGIN
      PERFORM public.admin_grant_spin_tickets(member_id,2,request_id);
      RAISE EXCEPTION 'Non-admin grant accepted';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM <> 'Hanya admin yang dapat memberikan tiket' THEN RAISE; END IF;
    END;
  END IF;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
  result := public.admin_grant_spin_tickets(member_id,2,request_id);
  IF (result->>'granted')::integer<>2 OR (SELECT count(*) FROM public.spin_tickets WHERE source='admin:'||request_id::text AND user_id=member_id)<>2 THEN RAISE EXCEPTION 'Manual grant must award two tickets'; END IF;
  PERFORM public.admin_grant_spin_tickets(member_id,2,request_id);
  IF (SELECT count(*) FROM public.spin_tickets)<>before_count+2 THEN RAISE EXCEPTION 'Replay must not duplicate tickets'; END IF;
END $$;
ROLLBACK;

-- Run against a test database, or inside this rollback-only transaction.
BEGIN;
DO $$
DECLARE d uuid; u uuid; t uuid; before_balance numeric; after_balance numeric; prize jsonb; n integer;
BEGIN
SELECT p.user_id,r.user_id INTO d,u FROM public.profiles p JOIN public.profiles r ON r.referral_code=p.referred_by WHERE p.user_id<>r.user_id LIMIT 1;
IF d IS NULL THEN RAISE EXCEPTION 'No referral pair for test'; END IF;
DELETE FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
DELETE FROM public.transactions WHERE user_id=d AND type='invest';
SELECT count(*) INTO n FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
IF n<>0 THEN RAISE EXCEPTION 'Registration alone must not award a spin'; END IF;
INSERT INTO public.transactions(user_id,type,amount,status) VALUES(d,'recharge',220000,'success');
SELECT count(*) INTO n FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
IF n<>0 THEN RAISE EXCEPTION 'Deposit must not award a spin'; END IF;
INSERT INTO public.transactions(user_id,type,amount,status) VALUES(d,'invest',120000,'pending');
SELECT count(*) INTO n FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
IF n<>0 THEN RAISE EXCEPTION 'Pending purchase must not award a spin'; END IF;
INSERT INTO public.transactions(user_id,type,amount,status) VALUES(d,'invest',119999,'success');
SELECT count(*) INTO n FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
IF n<>0 THEN RAISE EXCEPTION 'Purchase below 120000 must not award a spin'; END IF;
INSERT INTO public.transactions(user_id,type,amount,status) VALUES(d,'invest',120000,'success');
SELECT count(*),min(id::text)::uuid INTO n,t FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
IF n<>1 THEN RAISE EXCEPTION '120000 purchase must award one spin'; END IF;
INSERT INTO public.transactions(user_id,type,amount,status) VALUES(d,'invest',480000,'success');
SELECT count(*) INTO n FROM public.spin_tickets WHERE user_id=u AND source='referral' AND source_user_id=d;
IF n<>1 THEN RAISE EXCEPTION 'Repeat purchase must not award another spin'; END IF;
PERFORM set_config('request.jwt.claim.sub',u::text,true);
SELECT balance INTO before_balance FROM public.profiles WHERE user_id=u;
prize := public.spin_lucky_wheel(t);
SELECT balance INTO after_balance FROM public.profiles WHERE user_id=u;
IF after_balance<>before_balance+(prize->>'amount')::numeric THEN RAISE EXCEPTION 'Reward balance mismatch'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.transactions WHERE user_id=u AND type='spin_reward' AND payment_metadata->>'ticket_id'=t::text) THEN RAISE EXCEPTION 'Missing reward history'; END IF;
BEGIN
PERFORM public.spin_lucky_wheel(t);
RAISE EXCEPTION 'Reused ticket accepted';
EXCEPTION WHEN OTHERS THEN IF SQLERRM='Reused ticket accepted' THEN RAISE; END IF;
END;
END $$;
ROLLBACK;

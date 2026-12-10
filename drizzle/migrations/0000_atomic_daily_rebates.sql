CREATE OR REPLACE FUNCTION public.claim_investment_atomic(_investment_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
 v_inv public.investments%ROWTYPE; v_ref timestamptz; v_next timestamptz; v_days integer; v_completed boolean; v_amount numeric; v_payout numeric; v_locked boolean;
 v_current uuid; v_parent uuid; v_code text; v_chain uuid[] := ARRAY[]::uuid[]; v_seen uuid[]; v_level integer; v_rate numeric; v_reward numeric; v_source_name text;
BEGIN
 IF auth.uid() IS NULL AND coalesce(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_inv FROM public.investments WHERE id=_investment_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('claimed',false,'reason','not_active'); END IF;
 IF coalesce(auth.role(),'') <> 'service_role' AND v_inv.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF v_inv.status <> 'active' OR v_inv.days_remaining <= 0 THEN RETURN jsonb_build_object('claimed',false,'reason','not_active'); END IF;
 v_ref:=coalesce(v_inv.last_claimed_at,v_inv.created_at);
 IF v_ref IS NULL OR now()<v_ref+interval '24 hours' THEN RETURN jsonb_build_object('claimed',false,'reason','not_due'); END IF;
 v_current:=v_inv.user_id; v_seen:=ARRAY[v_current];
 FOR v_level IN 1..3 LOOP
   SELECT referred_by INTO v_code FROM public.profiles WHERE user_id=v_current;
   EXIT WHEN v_code IS NULL OR v_code='';
   SELECT user_id INTO v_parent FROM public.profiles WHERE referral_code=v_code ORDER BY user_id LIMIT 1;
   EXIT WHEN v_parent IS NULL OR v_parent=ANY(v_seen);
   v_chain:=array_append(v_chain,v_parent); v_seen:=array_append(v_seen,v_parent); v_current:=v_parent;
 END LOOP;
 -- Stable profile lock order prevents concurrent claims from overwriting shared upline balances.
 PERFORM 1 FROM public.profiles WHERE user_id=ANY(v_seen) ORDER BY user_id FOR UPDATE;
 SELECT name INTO v_source_name FROM public.profiles WHERE user_id=v_inv.user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil member tidak ditemukan'; END IF;
 v_next:=v_ref+interval '24 hours'; v_days:=v_inv.days_remaining-1; v_completed:=v_days<=0; v_amount:=v_inv.daily_income; v_locked:=coalesce(v_inv.profit_mode,'daily')='locked';
 UPDATE public.investments SET total_earned=coalesce(total_earned,0)+v_amount,days_remaining=v_days,last_claimed_at=v_next,status=CASE WHEN v_completed THEN 'completed' ELSE 'active' END WHERE id=v_inv.id;
 IF v_locked AND NOT v_completed THEN RETURN jsonb_build_object('claimed',true,'amount',0,'user_id',v_inv.user_id,'completed',false,'locked_accrual',true,'next_claim_at',v_next,'new_days_remaining',v_days); END IF;
 v_payout:=CASE WHEN v_locked THEN coalesce(v_inv.total_income,v_inv.daily_income*v_inv.validity) ELSE v_amount END;
 INSERT INTO public.transactions(user_id,type,amount,status,description,payment_metadata) VALUES(v_inv.user_id,'income',v_payout,'success',CASE WHEN v_locked THEN 'Payout kontrak selesai ' ELSE 'Profit otomatis ' END || v_inv.product_name,jsonb_build_object('investment_id',v_inv.id,'claim_cycle',v_next,'locked_payout',v_locked));
 UPDATE public.profiles SET balance=coalesce(balance,0)+v_payout,total_income=coalesce(total_income,0)+v_payout WHERE user_id=v_inv.user_id;
 IF cardinality(v_chain)>0 THEN
   FOR v_level IN 1..cardinality(v_chain) LOOP
     v_rate:=CASE v_level WHEN 1 THEN 0.08 WHEN 2 THEN 0.02 ELSE 0.01 END;
     v_reward:=floor(v_payout*v_rate);
     IF v_reward>0 THEN
       UPDATE public.profiles SET balance=coalesce(balance,0)+v_reward,rabat_income=coalesce(rabat_income,0)+v_reward,total_income=coalesce(total_income,0)+v_reward WHERE user_id=v_chain[v_level];
       INSERT INTO public.transactions(user_id,type,amount,status,description,payment_metadata) VALUES(v_chain[v_level],'rabat',v_reward,'success','Rabat Level ' || substr('ABC',v_level,1) || ' (' || (v_rate*100)::integer || '%) dari profit harian ' || coalesce(v_source_name,'Member'),jsonb_build_object('investment_id',v_inv.id,'claim_cycle',v_next,'source_user_id',v_inv.user_id,'referral_level',substr('ABC',v_level,1),'rebate_rate',v_rate));
     END IF;
   END LOOP;
 END IF;
 RETURN jsonb_build_object('claimed',true,'amount',v_payout,'user_id',v_inv.user_id,'completed',v_completed,'locked_payout',v_locked,'next_claim_at',v_next,'new_days_remaining',v_days);
END;
$function$;
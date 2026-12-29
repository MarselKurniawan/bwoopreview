CREATE OR REPLACE FUNCTION public.guard_member_profile_money() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND NOT coalesce(public.has_role((select auth.uid()),'admin'),false) THEN
  IF TG_OP='INSERT' THEN
   IF coalesce(NEW.balance,0)<>0 OR coalesce(NEW.total_income,0)<>0 OR coalesce(NEW.total_recharge,0)<>0 OR coalesce(NEW.total_withdraw,0)<>0 OR coalesce(NEW.team_income,0)<>0 OR coalesce(NEW.rabat_income,0)<>0 THEN RAISE EXCEPTION 'Saldo awal hanya dapat dibuat oleh sistem' USING ERRCODE='42501'; END IF;
  ELSE
   IF NEW.user_id IS DISTINCT FROM OLD.user_id OR coalesce(NEW.balance,0)>coalesce(OLD.balance,0) OR NEW.total_income IS DISTINCT FROM OLD.total_income OR NEW.total_recharge IS DISTINCT FROM OLD.total_recharge OR NEW.total_withdraw IS DISTINCT FROM OLD.total_withdraw OR NEW.team_income IS DISTINCT FROM OLD.team_income OR NEW.rabat_income IS DISTINCT FROM OLD.rabat_income THEN RAISE EXCEPTION 'Penambahan saldo hanya dapat dilakukan oleh sistem' USING ERRCODE='42501'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_member_profile_money BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_member_profile_money();
CREATE OR REPLACE FUNCTION public.guard_gateway_transaction_origin() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND (NEW.type IN ('recharge','deposit') OR NEW.payment_method='MITEPAY_QRIS') THEN RAISE EXCEPTION 'Pembayaran hanya dapat dibuat oleh layanan pembayaran' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_gateway_transaction_origin BEFORE INSERT ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.guard_gateway_transaction_origin();
CREATE OR REPLACE FUNCTION public.confirm_mitepay_deposit(_transaction_id uuid,_paid_amount numeric,_source text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tx public.transactions%ROWTYPE; v_expected numeric; v_balance numeric;
BEGIN
 IF coalesce(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_tx FROM public.transactions WHERE id=_transaction_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Transaksi tidak ditemukan'; END IF;
 IF v_tx.payment_method IS DISTINCT FROM 'MITEPAY_QRIS' OR v_tx.type NOT IN ('recharge','deposit') THEN RAISE EXCEPTION 'Transaksi bukan deposit QRIS'; END IF;
 IF v_tx.status <> 'pending' THEN RETURN jsonb_build_object('credited',false,'amount',0,'status',v_tx.status); END IF;
 v_expected:=coalesce(nullif(v_tx.payment_metadata->>'total_bayar','')::numeric,v_tx.amount);
 IF v_tx.amount IS NULL OR v_tx.amount<=0 OR v_tx.amount<>trunc(v_tx.amount) OR _paid_amount IS NULL OR _paid_amount<>v_expected OR _paid_amount<v_tx.amount THEN RAISE EXCEPTION 'Nominal pembayaran tidak sesuai'; END IF;
 UPDATE public.profiles SET balance=coalesce(balance,0)+v_tx.amount,updated_at=now() WHERE user_id=v_tx.user_id RETURNING balance INTO v_balance;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil member tidak ditemukan'; END IF;
 UPDATE public.transactions SET status='success',payment_metadata=coalesce(payment_metadata,'{}'::jsonb)||jsonb_build_object('paid_amount',_paid_amount,'confirmed_by',_source,'confirmed_at',now()) WHERE id=v_tx.id;
 RETURN jsonb_build_object('credited',true,'amount',v_tx.amount,'balance',v_balance,'status','success');
END $$;
REVOKE EXECUTE ON FUNCTION public.confirm_mitepay_deposit(uuid,numeric,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_mitepay_deposit(uuid,numeric,text) TO service_role;
ALTER POLICY "Members read article photos" ON storage.objects TO authenticated USING (
 bucket_id='article-images' AND (
 owner_id=(select auth.uid()::text) OR (select public.has_role((select auth.uid()),'admin')) OR
 EXISTS (SELECT 1 FROM public.news_articles a WHERE a.is_active AND a.published_at<=now() AND a.image_url='article-images/'||storage.objects.name)
 )
);
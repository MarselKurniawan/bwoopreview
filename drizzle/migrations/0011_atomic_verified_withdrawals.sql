CREATE TABLE public.withdrawal_reservations (
 transaction_id uuid PRIMARY KEY REFERENCES public.transactions(id),
 request_id uuid NOT NULL UNIQUE,
 user_id uuid NOT NULL,
 bank_account_id uuid NOT NULL,
 gross_amount numeric NOT NULL CHECK (gross_amount >= 50000 AND gross_amount=trunc(gross_amount)),
 tax_fee numeric NOT NULL,
 net_amount numeric NOT NULL,
 account_snapshot jsonb NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','rejected')),
 refunded_at timestamptz,
 decided_by uuid,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (net_amount = gross_amount-tax_fee AND tax_fee>=0 AND net_amount>0)
);
GRANT SELECT ON public.withdrawal_reservations TO authenticated;
GRANT ALL ON public.withdrawal_reservations TO service_role;
ALTER TABLE public.withdrawal_reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own verified withdrawals" ON public.withdrawal_reservations FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX withdrawal_reservations_user_created_idx ON public.withdrawal_reservations(user_id,created_at);
CREATE INDEX withdrawal_reservations_bank_idx ON public.withdrawal_reservations(bank_account_id);
CREATE TABLE public.withdrawal_security_holds (
 user_id uuid PRIMARY KEY,
 reason text NOT NULL,
 evidence jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.withdrawal_security_holds TO authenticated;
GRANT ALL ON public.withdrawal_security_holds TO service_role;
ALTER TABLE public.withdrawal_security_holds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read withdrawal incident evidence" ON public.withdrawal_security_holds FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE OR REPLACE FUNCTION public.guard_withdrawal_writes() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user IN ('anon','authenticated') AND (NEW.type IN ('withdraw','withdrawal') OR (TG_OP='UPDATE' AND OLD.type IN ('withdraw','withdrawal'))) THEN
  RAISE EXCEPTION 'Penarikan hanya dapat diproses melalui layanan penarikan terverifikasi' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_withdrawal_writes BEFORE INSERT OR UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.guard_withdrawal_writes();
CREATE OR REPLACE FUNCTION public.request_withdrawal(_gross_amount numeric,_bank_account_id uuid,_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); bal numeric; acct public.bank_accounts%ROWTYPE; prior public.withdrawal_reservations%ROWTYPE; tid uuid; rate numeric; fee numeric; net numeric; snap jsonb; day_start timestamptz:=(date_trunc('day',now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta');
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Silakan masuk untuk menarik dana' USING ERRCODE='42501'; END IF;
 IF _gross_amount IS NULL OR _gross_amount<50000 OR _gross_amount<>trunc(_gross_amount) OR _gross_amount>9007199254740991 OR _bank_account_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'Nominal atau rekening penarikan tidak valid'; END IF;
 SELECT coalesce(balance,0) INTO bal FROM public.profiles WHERE user_id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil tidak ditemukan'; END IF;
 IF EXISTS(SELECT 1 FROM public.withdrawal_security_holds WHERE user_id=uid) THEN RAISE EXCEPTION 'Penarikan akun ditahan untuk pemeriksaan. Hubungi layanan'; END IF;
 SELECT * INTO prior FROM public.withdrawal_reservations WHERE request_id=_request_id;
 IF FOUND THEN
  IF prior.user_id IS DISTINCT FROM uid OR prior.gross_amount IS DISTINCT FROM _gross_amount OR prior.bank_account_id IS DISTINCT FROM _bank_account_id THEN RAISE EXCEPTION 'Identitas permintaan sudah digunakan' USING ERRCODE='42501'; END IF;
  RETURN jsonb_build_object('transaction_id',prior.transaction_id,'net_amount',prior.net_amount,'tax_fee',prior.tax_fee,'balance',bal,'replayed',true,'status',prior.status);
 END IF;
 IF EXISTS(SELECT 1 FROM public.transactions WHERE user_id=uid AND type IN ('withdraw','withdrawal') AND (status='pending' OR (status IN ('success','approved','completed') AND created_at>=day_start))) THEN RAISE EXCEPTION 'Penarikan hanya satu kali per hari WIB dan tidak boleh ada permintaan yang masih diproses'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.rentals WHERE user_id=uid AND public.is_vip_product_active(status,days_remaining,created_at,validity)) THEN RAISE EXCEPTION 'Penarikan membutuhkan produk yang masih aktif'; END IF;
 SELECT * INTO acct FROM public.bank_accounts WHERE id=_bank_account_id AND user_id=uid FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Rekening tujuan bukan milik akun ini' USING ERRCODE='42501'; END IF;
 IF bal<_gross_amount THEN RAISE EXCEPTION 'Saldo tidak cukup untuk penarikan'; END IF;
 rate:=CASE WHEN _gross_amount>1000000 THEN 0.08 WHEN _gross_amount>200000 THEN 0.10 ELSE 0.12 END;
 fee:=floor(_gross_amount*rate); net:=_gross_amount-fee;
 snap:=jsonb_build_object('bank_code',split_part(acct.provider,'|',1),'bank_label',CASE WHEN position('|' in acct.provider)>0 THEN split_part(acct.provider,'|',2) ELSE acct.provider END,'account_number',acct.account_number,'account_name',acct.account_name,'account_type',acct.account_type);
 UPDATE public.profiles SET balance=bal-_gross_amount WHERE user_id=uid;
 INSERT INTO public.transactions(user_id,type,amount,status,description,payment_reference,payment_metadata) VALUES(uid,'withdraw',net,'pending','Penarikan saldo terverifikasi','withdrawal:'||_request_id::text,snap||jsonb_build_object('gross_amount',_gross_amount,'tax_fee',fee,'tax_rate',rate,'net_amount',net,'verified_withdrawal',true)) RETURNING id INTO tid;
 INSERT INTO public.withdrawal_reservations(transaction_id,request_id,user_id,bank_account_id,gross_amount,tax_fee,net_amount,account_snapshot) VALUES(tid,_request_id,uid,acct.id,_gross_amount,fee,net,snap);
 RETURN jsonb_build_object('transaction_id',tid,'net_amount',net,'tax_fee',fee,'balance',bal-_gross_amount,'replayed',false,'status','pending');
END $$;
REVOKE ALL ON FUNCTION public.request_withdrawal(numeric,uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(numeric,uuid,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_decide_withdrawal(_transaction_id uuid,_decision text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE aid uuid:=auth.uid(); tx public.transactions%ROWTYPE; reserve public.withdrawal_reservations%ROWTYPE; uid uuid; bal numeric;
BEGIN
 IF aid IS NULL OR NOT public.has_role(aid,'admin') THEN RAISE EXCEPTION 'Hanya admin yang dapat memproses penarikan' USING ERRCODE='42501'; END IF;
 IF _decision IS NULL OR _decision NOT IN ('success','rejected') OR _transaction_id IS NULL THEN RAISE EXCEPTION 'Keputusan penarikan tidak valid'; END IF;
 SELECT user_id INTO uid FROM public.transactions WHERE id=_transaction_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Transaksi tidak ditemukan'; END IF;
 SELECT coalesce(balance,0) INTO bal FROM public.profiles WHERE user_id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil tidak ditemukan'; END IF;
 SELECT * INTO tx FROM public.transactions WHERE id=_transaction_id FOR UPDATE;
 SELECT * INTO reserve FROM public.withdrawal_reservations WHERE transaction_id=_transaction_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Penarikan lama belum memiliki bukti potongan terverifikasi. Jangan transfer atau refund otomatis'; END IF;
 IF EXISTS(SELECT 1 FROM public.withdrawal_security_holds WHERE user_id=uid) THEN RAISE EXCEPTION 'Penarikan ditahan untuk pemeriksaan'; END IF;
 IF tx.type NOT IN ('withdraw','withdrawal') OR tx.user_id IS DISTINCT FROM reserve.user_id OR tx.amount IS DISTINCT FROM reserve.net_amount OR tx.payment_metadata IS DISTINCT FROM (reserve.account_snapshot || jsonb_build_object('gross_amount',reserve.gross_amount,'tax_fee',reserve.tax_fee,'tax_rate',CASE WHEN reserve.gross_amount>1000000 THEN 0.08 WHEN reserve.gross_amount>200000 THEN 0.10 ELSE 0.12 END,'net_amount',reserve.net_amount,'verified_withdrawal',true)) THEN RAISE EXCEPTION 'Rincian penarikan tidak cocok dengan bukti potongan'; END IF;
 IF reserve.status<>'pending' THEN
  IF reserve.status IS DISTINCT FROM _decision OR tx.status IS DISTINCT FROM reserve.status THEN RAISE EXCEPTION 'Penarikan sudah diproses dengan keputusan berbeda'; END IF;
  RETURN jsonb_build_object('status',reserve.status,'refunded',false,'replayed',true,'balance',bal);
 END IF;
 IF tx.status IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'Status transaksi tidak valid'; END IF;
 IF _decision='rejected' THEN
  UPDATE public.profiles SET balance=coalesce(balance,0)+reserve.gross_amount WHERE user_id=uid RETURNING balance INTO bal;
 END IF;
 UPDATE public.withdrawal_reservations SET status=_decision,decided_by=aid,refunded_at=CASE WHEN _decision='rejected' THEN now() ELSE NULL END WHERE transaction_id=_transaction_id;
 UPDATE public.transactions SET status=_decision WHERE id=_transaction_id;
 RETURN jsonb_build_object('status',_decision,'refunded',_decision='rejected','refund_amount',CASE WHEN _decision='rejected' THEN reserve.gross_amount ELSE 0 END,'balance',bal,'replayed',false);
END $$;
REVOKE ALL ON FUNCTION public.admin_decide_withdrawal(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_decide_withdrawal(uuid,text) TO authenticated;
COMMENT ON TABLE public.withdrawal_reservations IS 'Trusted withdrawal debit evidence. Never derive refunds from member-supplied transaction metadata. Legacy withdrawals without evidence require manual review.';
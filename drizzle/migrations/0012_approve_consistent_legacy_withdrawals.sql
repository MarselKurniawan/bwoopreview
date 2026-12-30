CREATE OR REPLACE FUNCTION public.admin_decide_withdrawal(_transaction_id uuid,_decision text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE aid uuid:=auth.uid(); tx public.transactions%ROWTYPE; reserve public.withdrawal_reservations%ROWTYPE; uid uuid; bal numeric; g numeric; fee numeric; rate numeric;
BEGIN
 IF aid IS NULL OR NOT public.has_role(aid,'admin') THEN RAISE EXCEPTION 'Hanya admin yang dapat memproses penarikan' USING ERRCODE='42501'; END IF;
 IF _decision IS NULL OR _decision NOT IN ('success','rejected') OR _transaction_id IS NULL THEN RAISE EXCEPTION 'Keputusan penarikan tidak valid'; END IF;
 SELECT user_id INTO uid FROM public.transactions WHERE id=_transaction_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Transaksi tidak ditemukan'; END IF;
 SELECT coalesce(balance,0) INTO bal FROM public.profiles WHERE user_id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil tidak ditemukan'; END IF;
 SELECT * INTO tx FROM public.transactions WHERE id=_transaction_id FOR UPDATE;
 SELECT * INTO reserve FROM public.withdrawal_reservations WHERE transaction_id=_transaction_id FOR UPDATE;
 IF NOT FOUND THEN
  -- Legacy withdrawal without trusted debit evidence: approval only, never a refund.
  IF tx.type NOT IN ('withdraw','withdrawal') THEN RAISE EXCEPTION 'Transaksi ini bukan penarikan'; END IF;
  IF EXISTS(SELECT 1 FROM public.withdrawal_security_holds WHERE user_id=uid) THEN RAISE EXCEPTION 'Penarikan ditahan untuk pemeriksaan'; END IF;
  IF _decision<>'success' THEN RAISE EXCEPTION 'Penarikan lama hanya bisa disetujui. Penolakan dan pengembalian saldo perlu pemeriksaan manual'; END IF;
  IF tx.status='success' AND coalesce(tx.payment_metadata->>'legacy_admin_approved','')='true' THEN
   RETURN jsonb_build_object('status','success','refunded',false,'replayed',true,'balance',bal);
  END IF;
  IF tx.status IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'Status transaksi tidak valid'; END IF;
  IF coalesce(tx.payment_metadata->>'gross_amount','') !~ '^[0-9]+$' OR coalesce(tx.payment_metadata->>'tax_fee','') !~ '^[0-9]+$' THEN RAISE EXCEPTION 'Rincian penarikan lama tidak lengkap. Perlu pemeriksaan manual'; END IF;
  g:=(tx.payment_metadata->>'gross_amount')::numeric; fee:=(tx.payment_metadata->>'tax_fee')::numeric;
  rate:=CASE WHEN g>1000000 THEN 0.08 WHEN g>200000 THEN 0.10 ELSE 0.12 END;
  IF g<50000 OR abs(fee-g*rate)>1 OR tx.amount IS DISTINCT FROM g-fee THEN RAISE EXCEPTION 'Nominal penarikan lama tidak cocok dengan pajaknya. Perlu pemeriksaan manual'; END IF;
  UPDATE public.transactions SET status='success',payment_metadata=coalesce(payment_metadata,'{}'::jsonb)||jsonb_build_object('legacy_admin_approved',true,'legacy_approved_by',aid,'legacy_approved_at',now()) WHERE id=_transaction_id;
  RETURN jsonb_build_object('status','success','refunded',false,'refund_amount',0,'balance',bal,'replayed',false,'legacy',true);
 END IF;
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
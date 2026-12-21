ALTER TABLE public.transactions DISABLE TRIGGER trg_spin_on_purchase;
CREATE OR REPLACE FUNCTION public.grant_spin_if_qualified(_downline_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Retained for older clients; tickets are now granted exclusively by admins.
  RETURN;
END;
$$;
COMMENT ON FUNCTION public.grant_spin_if_qualified(uuid) IS 'DEPRECATED: automatic referral tickets disabled; use role-checked admin_grant_spin_tickets.';
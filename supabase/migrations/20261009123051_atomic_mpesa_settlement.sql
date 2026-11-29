-- Idempotently settle a payment and credit the learner in one database transaction.
-- Only the trusted server-side service_role may execute this function.
BEGIN;
CREATE OR REPLACE FUNCTION public.complete_mpesa_transaction(p_checkout_request_id text)
RETURNS TABLE (
  settled_status public.mpesa_status,
  receipt_number text,
  settled_learner_id uuid,
  credited_days integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  tx public.mpesa_transactions%ROWTYPE;
  affected integer;
BEGIN
  SELECT * INTO tx
  FROM public.mpesa_transactions
  WHERE checkout_request_id = p_checkout_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'M-Pesa transaction not found';
  END IF;

  IF tx.status = 'COMPLETED'::public.mpesa_status THEN
    RETURN QUERY SELECT tx.status, tx.mpesa_receipt_number, tx.learner_id, tx.days_credited;
    RETURN;
  END IF;

  IF tx.status <> 'PENDING'::public.mpesa_status OR tx.mpesa_receipt_number IS NULL OR tx.learner_id IS NULL THEN
    RAISE EXCEPTION 'M-Pesa transaction is not eligible for settlement';
  END IF;

  UPDATE public.profiles
  SET days_remaining = COALESCE(days_remaining, 0) + tx.days_credited,
      payment_status = 'paid'::public.payment_status
  WHERE id = tx.learner_id;
  GET DIAGNOSTICS affected = ROW_COUNT;

  IF affected <> 1 THEN
    RAISE EXCEPTION 'Learner profile not found for payment settlement';
  END IF;

  UPDATE public.mpesa_transactions
  SET status = 'COMPLETED'::public.mpesa_status,
      completed_at = now(),
      result_desc = 'Safaricom confirmed payment'
  WHERE id = tx.id;

  RETURN QUERY SELECT 'COMPLETED'::public.mpesa_status, tx.mpesa_receipt_number, tx.learner_id, tx.days_credited;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_mpesa_transaction(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_mpesa_transaction(text) TO service_role;
COMMIT;

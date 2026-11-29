create or replace function public.get_school_payment_summary()
returns table (
  total_revenue numeric,
  successful_transactions bigint,
  pending_transactions bigint,
  transaction_count bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    coalesce(sum(t.amount) filter (where upper(t.status::text) in ('SUCCESS', 'COMPLETED', 'COMPLETE')), 0)::numeric as total_revenue,
    count(*) filter (where upper(t.status::text) in ('SUCCESS', 'COMPLETED', 'COMPLETE')) as successful_transactions,
    count(*) filter (where upper(t.status::text) in ('PENDING', 'PROCESSING')) as pending_transactions,
    count(*) as transaction_count
  from public.mpesa_transactions t;
$$;
revoke all on function public.get_school_payment_summary() from public, anon;
grant execute on function public.get_school_payment_summary() to authenticated;

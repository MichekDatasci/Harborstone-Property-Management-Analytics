alter table public.payments
  add column if not exists transaction_reference text;

alter table public.payments
  drop constraint if exists payments_status_check;

alter table public.payments
  add constraint payments_status_check
  check (status in ('paid', 'partial', 'overdue', 'upcoming', 'pending'));

create unique index if not exists payments_transaction_reference_uidx
  on public.payments (upper(transaction_reference))
  where transaction_reference is not null;

add for me number 2 and 3

-- Stripe Checkout: link a pending payment to its Checkout Session so the
-- webhook can mark it paid or failed. Also makes sure 'failed' is allowed.
alter table public.payments
  add column if not exists stripe_session_id text,
  add column if not exists failure_reason text;

alter table public.payments
  drop constraint if exists payments_status_check;

alter table public.payments
  add constraint payments_status_check
  check (status in ('paid', 'partial', 'overdue', 'upcoming', 'pending', 'failed'));

create unique index if not exists payments_stripe_session_id_uidx
  on public.payments (stripe_session_id)
  where stripe_session_id is not null;

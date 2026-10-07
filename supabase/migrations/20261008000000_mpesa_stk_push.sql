-- M-Pesa STK push: link a pending payment to its CheckoutRequestID so the
-- Safaricom callback can mark it paid or failed. Also allows 'failed'.
alter table public.payments
  add column if not exists transaction_reference text,
  add column if not exists checkout_request_id text,
  add column if not exists failure_reason text;

alter table public.payments
  drop constraint if exists payments_status_check;

alter table public.payments
  add constraint payments_status_check
  check (status in ('paid', 'partial', 'overdue', 'upcoming', 'pending', 'failed'));

create unique index if not exists payments_checkout_request_id_uidx
  on public.payments (checkout_request_id)
  where checkout_request_id is not null;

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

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

-- Tenants may remove their own maintenance requests once they are finished.
drop policy if exists "Tenants can delete their finished maintenance requests"
  on public.maintenance_requests;
create policy "Tenants can delete their finished maintenance requests"
  on public.maintenance_requests for delete to authenticated
  using (
    (select public.is_property_tenant())
    and (select public.is_my_tenant_record(maintenance_requests.tenant_id))
    and status in ('resolved', 'cancelled')
  );

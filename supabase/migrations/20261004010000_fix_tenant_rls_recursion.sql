create or replace function public.tenant_can_read_property(
  target_property_id bigint
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tenants as tenant
    where tenant.property_id = target_property_id
      and tenant.auth_user_id = (select auth.uid())
  );
$$;

create or replace function public.is_my_tenant_record(target_tenant_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tenants as tenant
    where tenant.id = target_tenant_id
      and tenant.auth_user_id = (select auth.uid())
  );
$$;

create or replace function public.can_submit_my_maintenance_request(
  target_tenant_id bigint,
  target_property_id bigint
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tenants as tenant
    join public.properties as property
      on property.id = tenant.property_id
    where tenant.id = target_tenant_id
      and tenant.auth_user_id = (select auth.uid())
      and tenant.property_id = target_property_id
      and property.id = target_property_id
      and property.manager_id::text = tenant.manager_id
  );
$$;

revoke all on function public.tenant_can_read_property(bigint)
  from public, anon;
revoke all on function public.is_my_tenant_record(bigint)
  from public, anon;
revoke all on function public.can_submit_my_maintenance_request(bigint, bigint)
  from public, anon;
grant execute on function public.tenant_can_read_property(bigint)
  to authenticated;
grant execute on function public.is_my_tenant_record(bigint)
  to authenticated;
grant execute on function public.can_submit_my_maintenance_request(bigint, bigint)
  to authenticated;

drop policy if exists "Tenants can read their assigned property"
  on public.properties;
drop policy if exists "Restrict property reads to manager or assigned tenant"
  on public.properties;
create policy "Tenants can read their assigned property"
  on public.properties for select to authenticated
  using (
    (select public.is_property_tenant())
    and (select public.tenant_can_read_property(properties.id))
  );
create policy "Restrict property reads to manager or assigned tenant"
  on public.properties as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and (select public.tenant_can_read_property(properties.id))
    )
  );

drop policy if exists "Tenants can read their own tenant record"
  on public.tenants;
drop policy if exists "Restrict tenant reads to manager or own record"
  on public.tenants;
create policy "Tenants can read their own tenant record"
  on public.tenants for select to authenticated
  using (
    (select public.is_property_tenant())
    and (select public.is_my_tenant_record(tenants.id))
  );
create policy "Restrict tenant reads to manager or own record"
  on public.tenants as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and (select public.is_my_tenant_record(tenants.id))
    )
  );

drop policy if exists "Tenants can read their own payments"
  on public.payments;
drop policy if exists "Restrict payment reads to manager or own records"
  on public.payments;
create policy "Tenants can read their own payments"
  on public.payments for select to authenticated
  using (
    (select public.is_property_tenant())
    and (select public.is_my_tenant_record(payments.tenant_id))
  );
create policy "Restrict payment reads to manager or own records"
  on public.payments as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and (select public.is_my_tenant_record(payments.tenant_id))
    )
  );

drop policy if exists "Tenants can read their own utility records"
  on public.utilities;
drop policy if exists "Restrict utility reads to manager or own records"
  on public.utilities;
create policy "Tenants can read their own utility records"
  on public.utilities for select to authenticated
  using (
    (select public.is_property_tenant())
    and (select public.is_my_tenant_record(utilities.tenant_id))
  );
create policy "Restrict utility reads to manager or own records"
  on public.utilities as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and (select public.is_my_tenant_record(utilities.tenant_id))
    )
  );

drop policy if exists "Tenants can read their maintenance requests"
  on public.maintenance_requests;
drop policy if exists "Restrict maintenance reads to manager or own requests"
  on public.maintenance_requests;
create policy "Tenants can read their maintenance requests"
  on public.maintenance_requests for select to authenticated
  using (
    (select public.is_property_tenant())
    and (
      select public.is_my_tenant_record(maintenance_requests.tenant_id)
    )
  );
create policy "Restrict maintenance reads to manager or own requests"
  on public.maintenance_requests as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and (
        select public.is_my_tenant_record(maintenance_requests.tenant_id)
      )
    )
  );

drop policy if exists "Tenants can submit maintenance requests for their home"
  on public.maintenance_requests;
create policy "Tenants can submit maintenance requests for their home"
  on public.maintenance_requests for insert to authenticated
  with check (
    (select public.is_property_tenant())
    and (
      select public.can_submit_my_maintenance_request(
        maintenance_requests.tenant_id,
        maintenance_requests.property_id
      )
    )
  );

alter table public.properties
  add column if not exists status text not null default 'vacant';

alter table public.tenants
  add column if not exists auth_user_id uuid
  references auth.users (id) on delete set null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'properties_status_check'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint properties_status_check
      check (status in ('occupied', 'vacant'));
  end if;
end;
$$;

create unique index if not exists tenants_auth_user_id_unique_idx
  on public.tenants (auth_user_id)
  where auth_user_id is not null;

alter table public.properties enable row level security;
alter table public.tenants enable row level security;
alter table public.payments enable row level security;
alter table public.utilities enable row level security;
alter table public.maintenance_requests enable row level security;

create or replace function public.is_property_tenant()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'tenant'
  );
$$;

revoke all on function public.is_property_tenant()
  from public, anon;
grant execute on function public.is_property_tenant()
  to authenticated;

drop policy if exists "Tenants can read their assigned property"
  on public.properties;
create policy "Tenants can read their assigned property"
  on public.properties for select to authenticated
  using (
    (select public.is_property_tenant())
    and exists (
      select 1
      from public.tenants as tenant
      where tenant.property_id = properties.id
        and tenant.auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Tenants can read their own tenant record"
  on public.tenants;
create policy "Tenants can read their own tenant record"
  on public.tenants for select to authenticated
  using (
    (select public.is_property_tenant())
    and auth_user_id = (select auth.uid())
  );

drop policy if exists "Tenants can read their own payments"
  on public.payments;
create policy "Tenants can read their own payments"
  on public.payments for select to authenticated
  using (
    (select public.is_property_tenant())
    and exists (
      select 1
      from public.tenants as tenant
      where tenant.id = payments.tenant_id
        and tenant.auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Tenants can read their own utility records"
  on public.utilities;
create policy "Tenants can read their own utility records"
  on public.utilities for select to authenticated
  using (
    (select public.is_property_tenant())
    and exists (
      select 1
      from public.tenants as tenant
      where tenant.id = utilities.tenant_id
        and tenant.auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Tenants can read their maintenance requests"
  on public.maintenance_requests;
create policy "Tenants can read their maintenance requests"
  on public.maintenance_requests for select to authenticated
  using (
    (select public.is_property_tenant())
    and exists (
      select 1
      from public.tenants as tenant
      where tenant.id = maintenance_requests.tenant_id
        and tenant.auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Restrict property reads to manager or assigned tenant"
  on public.properties;
create policy "Restrict property reads to manager or assigned tenant"
  on public.properties as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and exists (
        select 1
        from public.tenants as tenant
        where tenant.property_id = properties.id
          and tenant.auth_user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Restrict tenant reads to manager or own record"
  on public.tenants;
create policy "Restrict tenant reads to manager or own record"
  on public.tenants as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and auth_user_id = (select auth.uid())
    )
  );

drop policy if exists "Restrict payment reads to manager or own records"
  on public.payments;
create policy "Restrict payment reads to manager or own records"
  on public.payments as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and exists (
        select 1
        from public.tenants as tenant
        where tenant.id = payments.tenant_id
          and tenant.auth_user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Restrict utility reads to manager or own records"
  on public.utilities;
create policy "Restrict utility reads to manager or own records"
  on public.utilities as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and exists (
        select 1
        from public.tenants as tenant
        where tenant.id = utilities.tenant_id
          and tenant.auth_user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Restrict maintenance reads to manager or own requests"
  on public.maintenance_requests;
create policy "Restrict maintenance reads to manager or own requests"
  on public.maintenance_requests as restrictive for select to authenticated
  using (
    (select public.is_property_manager())
    or (
      (select public.is_property_tenant())
      and exists (
        select 1
        from public.tenants as tenant
        where tenant.id = maintenance_requests.tenant_id
          and tenant.auth_user_id = (select auth.uid())
      )
    )
  );

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tenants'
      and column_name = 'user_id'
  ) then
    execute $statement$
      update public.tenants as tenant
      set auth_user_id = tenant.user_id
      from public.profiles as profile
      where profile.id = tenant.user_id
        and profile.role = 'tenant'
        and tenant.auth_user_id is null
    $statement$;
  end if;
end;
$$;

update public.properties as property
set status = case
  when exists (
    select 1
    from public.tenants as tenant
    where tenant.property_id = property.id
  ) then 'occupied'
  else 'vacant'
end;

create or replace function public.sync_property_occupancy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    update public.properties as property
    set status = case
      when exists (
        select 1
        from public.tenants as tenant
        where tenant.property_id = old.property_id
      ) then 'occupied'
      else 'vacant'
    end
    where property.id = old.property_id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    update public.properties as property
    set status = case
      when exists (
        select 1
        from public.tenants as tenant
        where tenant.property_id = new.property_id
      ) then 'occupied'
      else 'vacant'
    end
    where property.id = new.property_id;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_property_occupancy()
  from public, anon, authenticated;

drop trigger if exists sync_property_occupancy
  on public.tenants;

create trigger sync_property_occupancy
  after insert or update or delete on public.tenants
  for each row
  execute function public.sync_property_occupancy();

do $$
declare
  target_table text;
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    foreach target_table in array array[
      'properties',
      'tenants',
      'payments',
      'utilities',
      'expenses',
      'maintenance_requests'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = target_table
      ) then
        execute format(
          'alter publication %I add table public.%I',
          'supabase_realtime',
          target_table
        );
      end if;
    end loop;
  end if;
end;
$$;

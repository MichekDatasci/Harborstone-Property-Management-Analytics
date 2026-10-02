create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null default 'tenant' check (role in ('manager', 'tenant')),
  created_at timestamptz not null default now()
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id) on delete cascade,
  code text not null,
  address text not null,
  house_name text not null,
  purpose text not null default 'Residential rental',
  monthly_rent numeric(12, 2) not null check (monthly_rent >= 0),
  lease_end date,
  status text not null default 'vacant' check (status in ('occupied', 'vacant')),
  created_at timestamptz not null default now(),
  unique (manager_id, code)
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id) on delete cascade,
  auth_user_id uuid unique references auth.users (id) on delete set null,
  property_id uuid not null references public.properties (id) on delete restrict,
  full_name text not null,
  email text not null,
  phone text,
  lease_start date,
  lease_end date,
  created_at timestamptz not null default now(),
  unique (manager_id, email)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete restrict,
  property_id uuid not null references public.properties (id) on delete restrict,
  rent_month date not null,
  payment_date date,
  amount numeric(12, 2) not null check (amount >= 0),
  method text not null default 'unrecorded',
  status text not null default 'paid' check (status in ('paid', 'partial', 'overdue', 'upcoming')),
  description text not null default 'Rent payment',
  created_at timestamptz not null default now()
);

create table public.utilities (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete restrict,
  billing_month date not null,
  water numeric(12, 2) not null default 0 check (water >= 0),
  electricity numeric(12, 2) not null default 0 check (electricity >= 0),
  waste numeric(12, 2) not null default 0 check (waste >= 0),
  status text not null default 'ready' check (status in ('ready', 'pending')),
  created_at timestamptz not null default now(),
  unique (tenant_id, billing_month)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id) on delete cascade,
  property_id uuid references public.properties (id) on delete set null,
  title text not null,
  category text not null default 'other',
  amount numeric(12, 2) not null check (amount >= 0),
  expense_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table public.maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete restrict,
  message text not null check (char_length(message) between 1 and 500),
  status text not null default 'submitted'
    check (status in ('submitted', 'in_progress', 'resolved', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index properties_manager_idx on public.properties (manager_id);
create index tenants_manager_idx on public.tenants (manager_id);
create index tenants_user_idx on public.tenants (auth_user_id);
create index payments_manager_month_idx on public.payments (manager_id, rent_month);
create index payments_tenant_month_idx on public.payments (tenant_id, rent_month);
create index utilities_manager_month_idx on public.utilities (manager_id, billing_month);
create index expenses_manager_date_idx on public.expenses (manager_id, expense_date);
create index maintenance_manager_created_idx on public.maintenance_requests (manager_id, created_at desc);
create index maintenance_tenant_created_idx on public.maintenance_requests (tenant_id, created_at desc);

create or replace function public.is_property_manager()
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
      and role = 'manager'
  );
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.tenants enable row level security;
alter table public.payments enable row level security;
alter table public.utilities enable row level security;
alter table public.expenses enable row level security;
alter table public.maintenance_requests enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Managers can manage their properties"
  on public.properties for all
  to authenticated
  using (manager_id = (select auth.uid()) and (select public.is_property_manager()))
  with check (manager_id = (select auth.uid()) and (select public.is_property_manager()));

create policy "Tenants can read their assigned property"
  on public.properties for select
  to authenticated
  using (
    exists (
      select 1
      from public.tenants t
      where t.property_id = properties.id
        and t.auth_user_id = (select auth.uid())
    )
  );

create policy "Managers can manage their tenant records"
  on public.tenants for all
  to authenticated
  using (manager_id = (select auth.uid()) and (select public.is_property_manager()))
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.manager_id = (select auth.uid())
    )
  );

create policy "Tenants can read their own tenant record"
  on public.tenants for select
  to authenticated
  using (auth_user_id = (select auth.uid()));

create policy "Managers can manage their payment records"
  on public.payments for all
  to authenticated
  using (manager_id = (select auth.uid()) and (select public.is_property_manager()))
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
    and exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.manager_id = (select auth.uid())
    )
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.manager_id = (select auth.uid())
    )
  );

create policy "Tenants can read their own payments"
  on public.payments for select
  to authenticated
  using (
    exists (
      select 1 from public.tenants t
      where t.id = payments.tenant_id
        and t.auth_user_id = (select auth.uid())
    )
  );

create policy "Managers can manage their utility records"
  on public.utilities for all
  to authenticated
  using (manager_id = (select auth.uid()) and (select public.is_property_manager()))
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
    and exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.manager_id = (select auth.uid())
    )
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.manager_id = (select auth.uid())
    )
  );

create policy "Tenants can read their own utility records"
  on public.utilities for select
  to authenticated
  using (
    exists (
      select 1 from public.tenants t
      where t.id = utilities.tenant_id
        and t.auth_user_id = (select auth.uid())
    )
  );

create policy "Managers can manage their expenses"
  on public.expenses for all
  to authenticated
  using (manager_id = (select auth.uid()) and (select public.is_property_manager()))
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
    and (
      property_id is null
      or exists (
        select 1 from public.properties p
        where p.id = property_id and p.manager_id = (select auth.uid())
      )
    )
  );

create policy "Managers can manage maintenance requests"
  on public.maintenance_requests for all
  to authenticated
  using (manager_id = (select auth.uid()) and (select public.is_property_manager()))
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
    and exists (
      select 1 from public.tenants t
      where t.id = tenant_id and t.manager_id = (select auth.uid())
    )
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.manager_id = (select auth.uid())
    )
  );

create policy "Tenants can read their maintenance requests"
  on public.maintenance_requests for select
  to authenticated
  using (
    exists (
      select 1 from public.tenants t
      where t.id = maintenance_requests.tenant_id
        and t.auth_user_id = (select auth.uid())
    )
  );

create policy "Tenants can submit maintenance requests for their home"
  on public.maintenance_requests for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.tenants t
      join public.properties p on p.id = t.property_id
      where t.id = tenant_id
        and t.auth_user_id = (select auth.uid())
        and t.manager_id = maintenance_requests.manager_id
        and p.id = maintenance_requests.property_id
        and p.manager_id = maintenance_requests.manager_id
    )
  );

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.properties to authenticated;
grant select, insert, update, delete on public.tenants to authenticated;
grant select, insert, update, delete on public.payments to authenticated;
grant select, insert, update, delete on public.utilities to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.maintenance_requests to authenticated;

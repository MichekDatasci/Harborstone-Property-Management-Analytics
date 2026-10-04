insert into public.profiles (id, full_name, role)
select
  users.id,
  coalesce(users.raw_user_meta_data ->> 'full_name', ''),
  'manager'
from auth.users as users
where users.raw_user_meta_data ->> 'account_type' = 'manager'
on conflict (id) do update
set
  role = 'manager',
  full_name = coalesce(
    nullif(public.profiles.full_name, ''),
    excluded.full_name
  );

create or replace function public.manager_owns_property(target_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.properties as p
    where p.id = target_property_id
      and p.manager_id = (select auth.uid())
  );
$$;

grant execute on function public.manager_owns_property(uuid) to authenticated;

drop policy if exists "Managers can manage their tenant records"
  on public.tenants;

create policy "Managers can manage their tenant records"
  on public.tenants
  for all
  to authenticated
  using (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
  )
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
    and (
      property_id is null
      or (select public.manager_owns_property(property_id))
    )
  );

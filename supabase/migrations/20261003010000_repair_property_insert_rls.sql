insert into public.profiles (id, full_name, role)
select
  users.id,
  coalesce(users.raw_user_meta_data ->> 'full_name', ''),
  'manager'
from auth.users as users
where users.raw_user_meta_data ->> 'account_type' = 'manager'
on conflict (id) do update
set role = excluded.role;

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

grant execute on function public.is_property_manager() to authenticated;

drop policy if exists "Managers can manage their properties"
  on public.properties;

create policy "Managers can manage their properties"
  on public.properties for all
  to authenticated
  using (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
  )
  with check (
    manager_id = (select auth.uid())
    and (select public.is_property_manager())
  );

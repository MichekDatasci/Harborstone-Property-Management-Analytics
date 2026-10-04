create or replace function public.link_verified_tenant_by_email(
  target_email text,
  target_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  pending_count integer;
  linked_tenant_id text;
begin
  if target_email is null or target_user_id is null then
    return false;
  end if;

  if not exists (
    select 1
    from auth.users as auth_user
    join public.profiles as profile on profile.id = auth_user.id
    where auth_user.id = target_user_id
      and lower(auth_user.email) = lower(target_email)
      and auth_user.email_confirmed_at is not null
      and profile.role = 'tenant'
  ) then
    return false;
  end if;

  select tenant.id::text
  into linked_tenant_id
  from public.tenants as tenant
  where tenant.auth_user_id = target_user_id;

  if linked_tenant_id is not null then
    update public.tenants as tenant
    set email = target_email
    where tenant.id::text = linked_tenant_id;
    return true;
  end if;

  select count(*)
  into pending_count
  from public.tenants as tenant
  where lower(tenant.email) = lower(target_email)
    and tenant.auth_user_id is null;

  if pending_count <> 1 then
    return false;
  end if;

  update public.tenants as tenant
  set auth_user_id = target_user_id
  where lower(tenant.email) = lower(target_email)
    and tenant.auth_user_id is null
  returning tenant.id::text into linked_tenant_id;

  return linked_tenant_id is not null;
end;
$$;

create or replace function public.manager_owns_property_ref(
  target_property_id text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.properties as property
    where property.id::text = target_property_id
      and property.manager_id::text = (select auth.uid())::text
  );
$$;

revoke all on function public.manager_owns_property_ref(text)
  from public, anon;
grant execute on function public.manager_owns_property_ref(text)
  to authenticated;

drop policy if exists "Managers can manage their tenant records"
  on public.tenants;

create policy "Managers can manage their tenant records"
  on public.tenants
  for all
  to authenticated
  using (
    manager_id::text = (select auth.uid())::text
    and (select public.is_property_manager())
  )
  with check (
    manager_id::text = (select auth.uid())::text
    and (select public.is_property_manager())
    and (
      property_id is null
      or (select public.manager_owns_property_ref(property_id::text))
    )
  );

alter table public.tenants
  alter column property_id drop not null;

create or replace function public.ensure_signed_in_tenant_record()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  signed_in_user_id uuid := (select auth.uid());
  signed_in_role text;
  signed_in_name text;
  signed_in_email text;
  email_confirmed_at timestamptz;
  manager_count integer;
  manager_user_id uuid;
  pending_count integer;
  inserted_count integer;
  manager_id_type text;
begin
  if signed_in_user_id is null then
    raise exception 'A signed-in tenant account is required.';
  end if;

  select profile.role,
         coalesce(
           nullif(profile.full_name, ''),
           nullif(auth_user.raw_user_meta_data ->> 'full_name', ''),
           nullif(split_part(auth_user.email, '@', 1), ''),
           'Tenant'
         ),
         auth_user.email,
         auth_user.email_confirmed_at
  into signed_in_role, signed_in_name, signed_in_email, email_confirmed_at
  from public.profiles as profile
  join auth.users as auth_user on auth_user.id = profile.id
  where profile.id = signed_in_user_id;

  if signed_in_role is distinct from 'tenant' then
    raise exception 'Only tenant accounts can create tenant records.';
  end if;

  if exists (
    select 1
    from public.tenants as tenant
    where tenant.auth_user_id = signed_in_user_id
  ) then
    return 'already_registered';
  end if;

  if signed_in_email is null or email_confirmed_at is null then
    raise exception 'Confirm your email address before registering as a tenant.';
  end if;

  select count(*)
  into pending_count
  from public.tenants as tenant
  where lower(tenant.email) = lower(signed_in_email)
    and tenant.auth_user_id is null;

  if pending_count > 1 then
    raise exception 'More than one tenant record uses this email. Ask the manager to resolve the duplicate records.';
  elsif pending_count = 1 then
    update public.tenants as tenant
    set auth_user_id = signed_in_user_id,
        full_name = coalesce(nullif(tenant.full_name, ''), signed_in_name)
    where lower(tenant.email) = lower(signed_in_email)
      and tenant.auth_user_id is null;

    return 'linked_existing_record';
  end if;

  select count(*), min(profile.id::text)::uuid
  into manager_count, manager_user_id
  from public.profiles as profile
  where profile.role = 'manager';

  if manager_count = 0 then
    raise exception 'No property manager account is configured yet.';
  elsif manager_count > 1 then
    raise exception 'More than one manager account is configured. Contact the property administrator to route your registration.';
  end if;

  select column_info.data_type
  into manager_id_type
  from information_schema.columns as column_info
  where column_info.table_schema = 'public'
    and column_info.table_name = 'tenants'
    and column_info.column_name = 'manager_id';

  if manager_id_type = 'uuid' then
    execute
      'insert into public.tenants (manager_id, full_name, email, auth_user_id)
       values ($1, $2, $3, $4)
       on conflict do nothing'
    using manager_user_id, signed_in_name, lower(signed_in_email), signed_in_user_id;
  else
    execute
      'insert into public.tenants (manager_id, full_name, email, auth_user_id)
       values ($1, $2, $3, $4)
       on conflict do nothing'
    using manager_user_id::text, signed_in_name, lower(signed_in_email), signed_in_user_id;
  end if;

  get diagnostics inserted_count = row_count;

  if not exists (
    select 1
    from public.tenants as tenant
    where tenant.auth_user_id = signed_in_user_id
  ) then
    raise exception 'The tenant record could not be created. Contact the property manager.';
  end if;

  if inserted_count = 0 then
    return 'already_registered';
  end if;
  return 'created';
end;
$$;

revoke all on function public.ensure_signed_in_tenant_record()
  from public, anon;
grant execute on function public.ensure_signed_in_tenant_record()
  to authenticated;

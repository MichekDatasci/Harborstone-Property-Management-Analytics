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
  linked_tenant_id uuid;
begin
  if target_email is null or target_user_id is null then
    return false;
  end if;

  if not exists (
    select 1
    from auth.users as u
    join public.profiles as p on p.id = u.id
    where u.id = target_user_id
      and lower(u.email) = lower(target_email)
      and u.email_confirmed_at is not null
      and p.role = 'tenant'
  ) then
    return false;
  end if;

  select count(*)
  into pending_count
  from public.tenants as t
  where lower(t.email) = lower(target_email)
    and t.auth_user_id is null;

  if pending_count <> 1 then
    return false;
  end if;

  update public.tenants
  set auth_user_id = target_user_id
  where lower(email) = lower(target_email)
    and auth_user_id is null
  returning id into linked_tenant_id;

  return linked_tenant_id is not null;
end;
$$;

revoke all on function public.link_verified_tenant_by_email(text, uuid)
  from public, anon, authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_role text;
begin
  account_role := case
    when new.raw_user_meta_data ->> 'account_type' = 'manager' then 'manager'
    else 'tenant'
  end;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    account_role
  )
  on conflict (id) do nothing;

  if account_role = 'tenant' and new.email_confirmed_at is not null then
    perform public.link_verified_tenant_by_email(new.email, new.id);
  end if;

  return new;
end;
$$;

create or replace function public.link_tenant_after_email_confirmation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_role text;
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  select p.role
  into account_role
  from public.profiles as p
  where p.id = new.id;

  if account_role = 'tenant' then
    perform public.link_verified_tenant_by_email(new.email, new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists link_tenant_after_email_confirmation
  on auth.users;

create trigger link_tenant_after_email_confirmation
  after update of email, email_confirmed_at on auth.users
  for each row
  when (new.email_confirmed_at is not null)
  execute function public.link_tenant_after_email_confirmation();

create or replace function public.link_registered_tenant_after_record_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  matching_user_id uuid;
begin
  select u.id
  into matching_user_id
  from auth.users as u
  join public.profiles as p on p.id = u.id
  where lower(u.email) = lower(new.email)
    and u.email_confirmed_at is not null
    and p.role = 'tenant';

  if matching_user_id is not null then
    perform public.link_verified_tenant_by_email(new.email, matching_user_id);
  end if;

  return new;
end;
$$;

drop trigger if exists link_registered_tenant_after_record_insert
  on public.tenants;

create trigger link_registered_tenant_after_record_insert
  after insert on public.tenants
  for each row
  execute function public.link_registered_tenant_after_record_insert();

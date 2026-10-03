create or replace function public.update_my_profile_name(new_full_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  cleaned_name text := btrim(new_full_name);
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to update your profile.';
  end if;

  if cleaned_name is null or char_length(cleaned_name) = 0 then
    raise exception 'Name cannot be empty.';
  end if;

  if char_length(cleaned_name) > 120 then
    raise exception 'Name must be 120 characters or fewer.';
  end if;

  update public.profiles
  set full_name = cleaned_name
  where id = (select auth.uid());

  if not found then
    raise exception 'Your profile could not be found.';
  end if;

  return cleaned_name;
end;
$$;

revoke all on function public.update_my_profile_name(text)
  from public, anon;
grant execute on function public.update_my_profile_name(text)
  to authenticated;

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

  select id
  into linked_tenant_id
  from public.tenants
  where auth_user_id = target_user_id;

  if linked_tenant_id is not null then
    update public.tenants
    set email = target_email
    where id = linked_tenant_id;
    return true;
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

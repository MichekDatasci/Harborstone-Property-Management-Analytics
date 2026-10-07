create or replace function public.complete_google_sign_in(requested_role text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  existing_role text;
  profile_created_at timestamptz;
  current_email text;
begin
  if current_user_id is null then
    raise exception 'You must be signed in to complete Google sign-in.';
  end if;

  if coalesce(
    (select auth.jwt()) -> 'app_metadata' ->> 'provider',
    ''
  ) <> 'google' then
    raise exception 'This action is only available for Google sign-in.';
  end if;

  if requested_role not in ('manager', 'tenant') then
    raise exception 'Choose a valid account type.';
  end if;

  select p.role, p.created_at, lower(u.email)
  into existing_role, profile_created_at, current_email
  from public.profiles as p
  join auth.users as u on u.id = p.id
  where p.id = current_user_id;

  if not found then
    raise exception 'Your account profile could not be found.';
  end if;

  if existing_role = 'manager' then
    return existing_role;
  end if;

  if requested_role = 'manager'
    and profile_created_at >= now() - interval '15 minutes'
    and not exists (
      select 1
      from public.tenants as t
      where t.auth_user_id = current_user_id
         or lower(t.email) = current_email
    )
  then
    update public.profiles
    set role = 'manager'
    where id = current_user_id;

    return 'manager';
  end if;

  return existing_role;
end;
$$;

revoke all on function public.complete_google_sign_in(text)
  from public, anon;
grant execute on function public.complete_google_sign_in(text)
  to authenticated;

insert into public.profiles (id, full_name, role)
select
  users.id,
  coalesce(users.raw_user_meta_data ->> 'full_name', ''),
  'manager'
from auth.users as users
where users.raw_user_meta_data ->> 'account_type' = 'manager'
on conflict (id) do update
set role = excluded.role;

alter table public.maintenance_requests
  add column if not exists request_type text not null default 'Maintenance',
  add column if not exists subject text not null default 'Maintenance request';

alter table public.maintenance_requests
  drop constraint if exists maintenance_requests_status_check,
  drop constraint if exists maintenance_requests_message_check,
  drop constraint if exists maintenance_requests_request_type_check,
  drop constraint if exists maintenance_requests_subject_check;

update public.maintenance_requests
set status = case lower(status)
  when 'submitted' then 'pending'
  when 'pending' then 'pending'
  when 'in_progress' then 'in_progress'
  when 'in progress' then 'in_progress'
  when 'resolved' then 'resolved'
  when 'completed' then 'resolved'
  when 'closed' then 'resolved'
  when 'cancelled' then 'rejected'
  when 'canceled' then 'rejected'
  when 'rejected' then 'rejected'
  else 'pending'
end;

alter table public.maintenance_requests
  alter column status set default 'pending',
  add constraint maintenance_requests_status_check
    check (status in ('pending', 'in_progress', 'resolved', 'rejected')),
  add constraint maintenance_requests_message_check
    check (char_length(btrim(message)) between 1 and 2000),
  add constraint maintenance_requests_request_type_check
    check (char_length(btrim(request_type)) between 1 and 60),
  add constraint maintenance_requests_subject_check
    check (char_length(btrim(subject)) between 1 and 120);

create table if not exists public.maintenance_request_updates (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.maintenance_requests (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_role text not null check (author_role in ('manager', 'tenant', 'system')),
  event_type text not null
    check (event_type in ('comment', 'created', 'edited', 'status')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists maintenance_request_updates_request_created_idx
  on public.maintenance_request_updates (request_id, created_at, id);

insert into public.maintenance_request_updates (
  request_id, author_id, author_role, event_type, body, created_at
)
select
  request.id,
  request.manager_id,
  'system',
  'created',
  format(
    'Existing request carried forward. Status at migration: %s.',
    replace(initcap(request.status), '_', ' ')
  ),
  request.created_at
from public.maintenance_requests as request
where not exists (
  select 1
  from public.maintenance_request_updates as history
  where history.request_id = request.id
);

alter table public.maintenance_request_updates enable row level security;

create or replace function public.can_access_maintenance_request(
  target_request_id text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.maintenance_requests as request
    where request.id::text = target_request_id
      and (
        (
          request.manager_id::text = (select auth.uid())::text
          and exists (
            select 1 from public.profiles as profile
            where profile.id::text = request.manager_id::text
              and profile.role = 'manager'
          )
          and exists (
            select 1 from public.properties as property
            where property.id::text = request.property_id::text
              and property.manager_id::text = request.manager_id::text
          )
        )
        or exists (
          select 1
          from public.tenants as tenant
          join public.profiles as profile on profile.id = tenant.auth_user_id
          where tenant.id::text = request.tenant_id::text
            and tenant.auth_user_id = (select auth.uid())
            and profile.role = 'tenant'
        )
      )
  );
$$;

create or replace function public.can_submit_maintenance_request(
  target_tenant_id text,
  target_property_id text,
  target_manager_id text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tenants as tenant
    join public.properties as property
      on property.id::text = tenant.property_id::text
    where tenant.id::text = target_tenant_id
      and tenant.manager_id::text = target_manager_id
      and property.id::text = target_property_id
      and property.manager_id::text = target_manager_id
      and exists (
        select 1 from public.profiles as manager
        where manager.id::text = target_manager_id
          and manager.role = 'manager'
      )
  );
$$;

revoke all on function public.can_access_maintenance_request(text)
  from public, anon;
revoke all on function public.can_submit_maintenance_request(text, text, text)
  from public, anon;
grant execute on function public.can_access_maintenance_request(text)
  to authenticated;
grant execute on function public.can_submit_maintenance_request(text, text, text)
  to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select pol.polname, tbl.relname
    from pg_policy as pol
    join pg_class as tbl on tbl.oid = pol.polrelid
    join pg_namespace as ns on ns.oid = tbl.relnamespace
    where ns.nspname = 'public'
      and tbl.relname in ('maintenance_requests', 'maintenance_request_updates')
  loop
    execute format(
      'drop policy if exists %I on public.%I',
      existing_policy.polname,
      existing_policy.relname
    );
  end loop;
end;
$$;

create policy "Participants can read maintenance requests"
  on public.maintenance_requests for select to authenticated
  using (public.can_access_maintenance_request(id::text));

create policy "Managers can submit maintenance requests"
  on public.maintenance_requests for insert to authenticated
  with check (
    manager_id::text = (select auth.uid())::text
    and public.can_submit_maintenance_request(
      tenant_id::text,
      property_id::text,
      manager_id::text
    )
  );

create policy "Tenants can submit their own requests"
  on public.maintenance_requests for insert to authenticated
  with check (
    exists (
      select 1
      from public.tenants as tenant
      join public.profiles as profile on profile.id = tenant.auth_user_id
      join public.properties as property
        on property.id::text = tenant.property_id::text
      where tenant.id::text = maintenance_requests.tenant_id::text
        and tenant.auth_user_id = (select auth.uid())
        and tenant.manager_id::text = maintenance_requests.manager_id::text
        and tenant.property_id::text = maintenance_requests.property_id::text
        and property.manager_id::text = maintenance_requests.manager_id::text
        and profile.role = 'tenant'
    )
  );

create policy "Participants can update maintenance requests"
  on public.maintenance_requests for update to authenticated
  using (public.can_access_maintenance_request(id::text))
  with check (public.can_access_maintenance_request(id::text));

create policy "Participants can delete maintenance requests"
  on public.maintenance_requests for delete to authenticated
  using (public.can_access_maintenance_request(id::text));

create or replace function public.protect_maintenance_request_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_role text;
begin
  if new.manager_id is distinct from old.manager_id
    or new.tenant_id is distinct from old.tenant_id
    or new.property_id is distinct from old.property_id
    or new.id is distinct from old.id
    or new.created_at is distinct from old.created_at then
    raise exception 'Request ownership and submission time cannot be changed.';
  end if;

  select profile.role
  into actor_role
  from public.profiles as profile
  where profile.id = (select auth.uid());

  if actor_role is null then
    raise exception 'A valid signed-in profile is required to edit this request.';
  end if;

  if new.status is distinct from old.status
    and not (
      actor_role = 'manager'
      and old.manager_id::text = (select auth.uid())::text
    ) then
    raise exception 'Only the assigned manager can change request status.';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger protect_maintenance_request_update
  before update on public.maintenance_requests
  for each row execute function public.protect_maintenance_request_update();

create policy "Participants can read request history"
  on public.maintenance_request_updates for select to authenticated
  using (public.can_access_maintenance_request(request_id::text));

create policy "Participants can add request comments"
  on public.maintenance_request_updates for insert to authenticated
  with check (
    event_type = 'comment'
    and author_id = (select auth.uid())
    and author_role = (
      select profile.role
      from public.profiles as profile
      where profile.id = (select auth.uid())
    )
    and public.can_access_maintenance_request(request_id::text)
  );

create or replace function public.set_maintenance_request_update_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_role text;
begin
  if new.event_type = 'comment' then
    if new.author_id is distinct from (select auth.uid()) then
      raise exception 'A request comment must be authored by the signed-in user.';
    end if;

    select profile.role
    into actor_role
    from public.profiles as profile
    where profile.id = (select auth.uid());

    if actor_role is null or actor_role not in ('manager', 'tenant') then
      raise exception 'A valid signed-in profile is required to comment.';
    end if;

    new.author_role := actor_role;
    new.created_at := now();
  end if;
  return new;
end;
$$;

create trigger set_maintenance_request_update_author
  before insert on public.maintenance_request_updates
  for each row execute function public.set_maintenance_request_update_author();

create or replace function public.record_maintenance_request_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid;
  actor_role text;
  details text;
begin
  actor_id := coalesce((select auth.uid()), new.manager_id);

  select profile.role
  into actor_role
  from public.profiles as profile
  where profile.id = actor_id;

  if tg_op = 'INSERT' then
    insert into public.maintenance_request_updates (
      request_id, author_id, author_role, event_type, body
    )
    values (
      new.id, actor_id, coalesce(actor_role, 'manager'), 'created',
      'Request submitted.'
    );
    return new;
  end if;

  if new.request_type is distinct from old.request_type then
    details := concat_ws(
      E'\n',
      details,
      format('Type changed from "%s" to "%s".', old.request_type, new.request_type)
    );
  end if;
  if new.subject is distinct from old.subject then
    details := concat_ws(
      E'\n',
      details,
      format('Subject changed from "%s" to "%s".', old.subject, new.subject)
    );
  end if;
  if new.message is distinct from old.message then
    details := concat_ws(
      E'\n',
      details,
      format('Details changed from "%s" to "%s".', old.message, new.message)
    );
  end if;
  if details is not null then
    insert into public.maintenance_request_updates (
      request_id, author_id, author_role, event_type, body
    )
    values (
      new.id, actor_id, coalesce(actor_role, 'manager'), 'edited',
      left(details, 2000)
    );
  end if;

  if new.status is distinct from old.status then
    insert into public.maintenance_request_updates (
      request_id, author_id, author_role, event_type, body
    )
    values (
      new.id, actor_id, coalesce(actor_role, 'manager'), 'status',
      format(
        'Status changed from %s to %s.',
        replace(initcap(old.status), '_', ' '),
        replace(initcap(new.status), '_', ' ')
      )
    );
  end if;

  return new;
end;
$$;

create trigger record_maintenance_request_history
  after insert or update on public.maintenance_requests
  for each row execute function public.record_maintenance_request_history();

grant select, insert, update, delete on public.maintenance_requests to authenticated;
grant select, insert on public.maintenance_request_updates to authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'maintenance_requests'
    ) then
      alter publication supabase_realtime add table public.maintenance_requests;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'maintenance_request_updates'
    ) then
      alter publication supabase_realtime add table public.maintenance_request_updates;
    end if;
  end if;
end;
$$;

do $$
declare
  tenant_attnum smallint;
  billing_month_attnum smallint;
begin
  select attnum
  into tenant_attnum
  from pg_attribute
  where attrelid = 'public.utilities'::regclass
    and attname = 'tenant_id'
    and not attisdropped;

  select attnum
  into billing_month_attnum
  from pg_attribute
  where attrelid = 'public.utilities'::regclass
    and attname = 'billing_month'
    and not attisdropped;

  if not exists (
    select 1
    from pg_index
    where indrelid = 'public.utilities'::regclass
      and indisunique
      and indisvalid
      and indpred is null
      and indnkeyatts = 2
      and indnatts = 2
      and indkey[0] = tenant_attnum
      and indkey[1] = billing_month_attnum
  ) then
    if exists (
      select 1
      from public.utilities
      group by tenant_id, billing_month
      having count(*) > 1
    ) then
      raise exception
        'Cannot add the utilities upsert key: duplicate tenant_id/billing_month rows exist. Resolve the duplicates, then rerun this migration.';
    end if;

    create unique index utilities_tenant_billing_month_uidx
      on public.utilities (tenant_id, billing_month);
  end if;
end
$$;

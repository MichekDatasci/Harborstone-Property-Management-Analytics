-- Tenants may remove their own maintenance requests once they are finished.
drop policy if exists "Tenants can delete their finished maintenance requests"
  on public.maintenance_requests;
create policy "Tenants can delete their finished maintenance requests"
  on public.maintenance_requests for delete to authenticated
  using (
    (select public.is_property_tenant())
    and (select public.is_my_tenant_record(maintenance_requests.tenant_id))
    and status in ('resolved', 'cancelled')
  );

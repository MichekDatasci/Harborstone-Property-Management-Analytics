# Supabase schema reference

This file records the live `public` schema reported for project
`unabfzjoubmzozcmymbe` on 2026-11-10. It is the integration reference for this
workspace; the historical SQL migrations do not fully describe the live
database. Refresh this inventory after database schema changes.

## Tables and columns

Columns are listed as `name type`; `?` means nullable.

| Table | Columns |
|---|---|
| `expenses` | `id bigint`, `property_id bigint?`, `expense_type text`, `amount numeric(12,2)`, `expense_date date?`, `description text?`, `created_at timestamptz?` |
| `maintenance` | `id bigint`, `tenant_id bigint?`, `title text`, `description text?`, `status text?`, `created_at timestamptz?`, `property_id bigint?` |
| `maintenance_requests` | `id bigint`, `tenant_id bigint?`, `property_id bigint?`, `title text?`, `description text?`, `status text?`, `created_at timestamptz?`, `manager_id text`, `message text?` |
| `notices` | `id bigint`, `title text`, `message text`, `created_at timestamptz?` |
| `payments` | `id bigint`, `tenant_id bigint?`, `property_id bigint?`, `amount numeric?`, `payment_date date?`, `month text?`, `rent_month text?`, `status text?`, `checkout_request_id text?`, `failure_reason text?`, `transaction_reference text?`, `stripe_session_id text?` |
| `profiles` | `id uuid`, `full_name text?`, `phone text?`, `role text`, `created_at timestamptz?` |
| `properties` | `id bigint`, `name text?`, `location text?`, `created_at timestamptz?`, `manager_id uuid?`, `address text?`, `house_name text`, `code text?`, `monthly_rent numeric?`, `lease_start date?`, `lease_end date?`, `purpose text?`, `status text` |
| `rent_payments` | `id bigint`, `tenant_id bigint?`, `amount numeric(12,2)`, `payment_date date?`, `month text`, `payment_method text?`, `status text?`, `transaction_reference text?`, `created_at timestamptz?`, `property_id bigint?`, `rent_month text?` |
| `tenants` | `id bigint`, `full_name text`, `phone text?`, `email text?`, `unit_id bigint?`, `move_in_date date?`, `status text?`, `created_at timestamptz?`, `user_id uuid?`, `property_id bigint?`, `lease_start date?`, `lease_end date?`, `manager_id text?`, `auth_user_id uuid?` |
| `units` | `id bigint`, `property_id bigint?`, `unit_number text`, `monthly_rent numeric(12,2)`, `status text?`, `created_at timestamptz?` |
| `utilities` | `id bigint`, `tenant_id bigint?`, `water integer?`, `electricity bigint?`, `amount numeric?`, `waste integer?`, `biling_month timestamptz?`, `billing_month varchar(50)?`, `manager_id varchar(50)?`, `property_id bigint?`, `status varchar(50)?` |
| `utility_bills` | `id bigint`, `tenant_id bigint?`, `bill_type text`, `amount numeric(12,2)`, `billing_month text`, `status text?`, `due_date date?`, `created_at timestamptz?`, `property_id bigint?` |

`profiles.id` references `auth.users.id`. `properties.manager_id` also
references `auth.users.id`. The legacy tables use `bigint` IDs; do not assume
UUID IDs from the original migration files apply to this live project.

## Existing foreign keys

- `expenses.property_id` → `properties.id`
- `maintenance.property_id` → `properties.id`
- `maintenance.tenant_id` → `tenants.id`
- `maintenance_requests.property_id` → `properties.id`
- `maintenance_requests.tenant_id` → `tenants.id`
- `payments.property_id` → `properties.id`
- `payments.tenant_id` → `tenants.id`
- `profiles.id` → `auth.users.id`
- `properties.manager_id` → `auth.users.id`
- `rent_payments.property_id` → `properties.id`
- `rent_payments.tenant_id` → `tenants.id`
- `tenants.auth_user_id` and `tenants.user_id` → `auth.users.id`
- `tenants.property_id` → `properties.id`
- `tenants.unit_id` → `units.id`
- `units.property_id` → `properties.id`
- `utilities.property_id` → `properties.id`
- `utilities.tenant_id` → `tenants.id`
- `utility_bills.property_id` → `properties.id`
- `utility_bills.tenant_id` → `tenants.id`

The request-management migration adds a unique key on
`maintenance_requests.id`, converts its legacy UUID-valued `manager_id` from
text to UUID, adds its manager/profile foreign key, and creates
`maintenance_request_updates.request_id` → `maintenance_requests.id`. History
uses `bigint` request IDs.

## Realtime and row security

The reported `supabase_realtime` publication includes `expenses`,
`maintenance_requests`, `payments`, `properties`, `tenants`, and `utilities`.
It does not include `maintenance_request_updates`; the request-management
migration adds it.

RLS is enabled on the reported public tables. The live report also included
legacy broad policies (including public request/payment reads and public
utility access). The request-management migration replaces policies on
`maintenance_requests` and `maintenance_request_updates` with participant-only
policies; it does not rewrite policies on unrelated tables.

## Application integration notes

- Use `maintenance_requests` as the one shared request record. Do not write
  separate tenant and manager request rows.
- Request IDs are `bigint`, `tenant_id` and `property_id` are `bigint`, and
  request `manager_id` is normalized to UUID by the request migration.
- Read request history in a separate query and group by `request_id`. This
  avoids depending on a PostgREST embedded relationship cache.
- Existing request relationships to `tenants` and `properties` support the
  workspace's request display embeds.
- Historical migration files describe an earlier UUID-based schema. When
  reconciling live changes, use the actual types above and add a forward
  migration rather than assuming the initial schema was applied verbatim.

# Harborstone Property Management

A plain-local React/Vite rental management system prototype for managing properties, tenants, rent, utilities, expenses, reports, online payments and tenant notifications.

## Run in Chrome from VS Code

1. Open the `rental-house-management` folder in VS Code.
2. Open the integrated terminal and run:

```bash
npm.cmd install
npm.cmd run dev:all
```

3. Open Chrome and visit `http://localhost:5173`.

These `npm.cmd` commands work in Windows PowerShell. `dev:all` starts both the Vite frontend and the local API server on port `8787`. To run only the frontend demo, use `npm.cmd run dev`; payment and email actions will show a demo fallback until the API is running.

## Stripe Checkout setup

Copy `.env.example` to `.env` and set:

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
APP_URL=http://localhost:5173
```

The app creates hosted Stripe Checkout sessions through `POST /api/create-checkout-session`. Keep Stripe keys on the server; never put them in React source or `VITE_*` variables. Configure your Stripe webhook endpoint to:

```text
POST /api/stripe-webhook
```

The webhook handles completed Checkout sessions and logs the payment event. Use a real database and idempotent payment record update before production use.

## Resend email setup

Set these values in `.env`:

```bash
RESEND_API_KEY=re_...
EMAIL_FROM=Harborstone <notifications@your-verified-domain.com>
```

The app supports:

- Rent due reminders through `POST /api/send-notification` with `type: "rent_due"`
- Utility update notifications with `type: "utilities_updated"`
- An optional scheduler controlled by `ENABLE_NOTIFICATION_SCHEDULER=true` and `TENANT_NOTIFICATIONS_JSON`

For production, replace the sample in-memory notification check with a persistent scheduler/queue and a real tenant database. Resend requires a verified sending domain for reliable delivery.

## Rent analytics

The manager sidebar now includes **Rent analytics**, showing total expected rent, collected rent, pending balances, collection rate, a collected-versus-pending KSh bar chart, collection by house, and follow-up recommendations. The month selector updates the selected reporting period label.

## KSh and payment methods

The interface displays rental and payment amounts in **KSh**. Managers can edit the property address, house name, client/tenant, rental purpose, and monthly rent from **Properties & houses**.

The payment controls support:

- Stripe Checkout
- M-Pesa
- Pochi la Biashara
- Bank transfer
- Cash

Stripe creates a hosted online Checkout session when configured. The manual methods show manager instructions and are ready to connect to your chosen Kenyan payment/till details.

## Included product features

- Manager and tenant role separation
- Persistent role session when Remember me is checked
- Tenant-only private portal
- Searchable and filterable tenant directory with local add-tenant and profile details
- Tenant portal maintenance requests, manager contact links and printable payment statements
- Properties, tenants, payments, utilities, expenses, reports and settings
- Manager-editable expense records
- CSV and PDF-ready exports
- Working dashboard and payment month pickers
- Persistent dark mode
- Stripe Checkout payment actions with demo fallback
- Resend rent reminders and utility update notifications with demo fallback
- Responsive layout for desktop, tablet and mobile

This is a front-end local prototype with a provider adapter layer. Authentication, authorization, payment records, tenant data storage, webhook idempotency and notification scheduling should be backed by production services before deployment.

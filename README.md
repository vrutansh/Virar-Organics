# Virar Organics

A single, deployment-ready Next.js application for an organic food storefront, administration, inventory-safe ordering, Razorpay TEST payments, and a compact sales CRM. It replaces WhatsApp ordering and spreadsheet follow-ups while addressing overselling stock and losing enquiries.

## Stack and architecture

Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS, PostgreSQL/Neon, Prisma 6, Zod, JWT HTTP-only cookies, bcryptjs, Razorpay, and Vitest. Browser pages call Route Handlers; small services own order, payment, and dashboard rules. Prisma uses Neon’s pooled URL at runtime and direct URL for migrations. Users own orders and authored lead notes; categories contain products; orders contain immutable item snapshots and one payment; payment events record idempotent deliveries; leads contain notes and follow-up dates. Products are soft-deleted.

```mermaid
flowchart LR
  Browser[Next.js customer/admin UI] --> Routes[App Router + Route Handlers]
  Routes --> Auth[JWT session and role checks]
  Routes --> Services[Order, payment and dashboard services]
  Services --> DB[(PostgreSQL via Prisma)]
  Browser --> Razorpay[Razorpay Test Checkout]
  Razorpay --> Verify[Signed checkout verification]
  Razorpay --> Webhook[Signed payment.captured webhook]
  Verify --> Services
  Webhook --> Services
```

## Local setup

Prerequisites: Node 24 (Node 22 is also supported), npm, and an isolated PostgreSQL database.

```bash
npm install
Copy-Item .env.example .env
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Set every non-empty value in `.env.example`. Use the Neon pooler for `DATABASE_URL` and non-pooler for `DIRECT_URL`. `JWT_SECRET` needs at least 32 random characters. The explicit, non-destructive seed uses upserts and never resets a database. Razorpay values may remain blank for COD-only development and produce a clear online-payment error.

Required variable names are `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and the three `DEMO_ADMIN_*`, `DEMO_SALES_*`, and `DEMO_CUSTOMER_*` email/password pairs shown with placeholders in `.env.example`. Tests additionally accept `TEST_DATABASE_URL` and `TEST_DIRECT_URL` for an isolated database or schema.

For Neon, copy the pooled connection string into `DATABASE_URL` and the direct connection string into `DIRECT_URL`. Keep `sslmode=require`. Next.js, Prisma CLI, the seed script, and the seed verification script all load the root `.env`; never commit it.

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:integration`, `db:generate`, `db:migrate`, `db:deploy`, `db:status`, `db:seed`, `db:sync-demo-users`, and `db:verify-seed`.

If only the designated demo credentials or roles need synchronization, run `npm run db:sync-demo-users`. This command reads the three `DEMO_*` account pairs from the root `.env`, normalizes their email addresses, updates only those exact accounts, and verifies their bcrypt hashes without touching products, stock, orders, customers, or leads.

After supplying `.env`, initialize and verify without resetting data:

```powershell
npm run db:generate
npm run db:status
npm run db:deploy
npm run db:seed
npm run db:verify-seed
npm run dev
```

## Authentication and permissions

The JWT cookie is HTTP-only, SameSite=Lax, Secure in production, and lasts seven days. Mutation routes reject cross-origin cookie requests. CUSTOMER can shop, checkout, see only their orders, and enquire. ADMIN has products, orders, leads, and metrics. SALES_EXECUTIVE is restricted to leads, notes, and follow-ups. The database role is checked on every request; UI visibility is not authorization.

## Inventory correctness

Checkout aggregates duplicate product IDs, sorts IDs, and starts one PostgreSQL transaction. For each item Prisma issues a conditional atomic decrement (`stock >= quantity`) and checks the affected row count. The transaction also creates the order, immutable snapshots, and payment. Any unavailable item throws HTTP 409 and rolls everything back. Stock is reserved for pending online orders and never deducted at capture.

Cancellation atomically claims an eligible PENDING/PAID order only when `stockRestoredAt` is null, then restores every item in the same transaction. Concurrent/repeated callers cannot claim twice. Paid cancellation and late capture become `REFUND_REQUIRED`; refunds are manual and out of scope.

## Razorpay TEST reliability

After local reservation, the backend creates a Razorpay order without holding a DB transaction and persists its unique ID. The browser only opens Checkout—it is not authoritative. `POST /api/webhooks/razorpay` reads the original body, verifies HMAC-SHA256 with timing-safe comparison, validates captured/INR/amount/order, and processes payment, order, and event atomically. Gateway event and payment IDs are unique. Replays are idempotent, shipped/delivered orders are not regressed, and cancelled orders remain cancelled with refund reconciliation.

Administrators manually cancel abandoned reservations. Automated expiry would need scheduled infrastructure and is a documented production improvement.

### Configure TEST mode

1. In the Razorpay Dashboard, switch to **Test Mode** and generate a Test Key ID and Key Secret.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and a separately chosen `RAZORPAY_WEBHOOK_SECRET` in `.env` and in the Vercel project. Never prefix the secret values with `NEXT_PUBLIC_`.
3. After deployment, create a Test Mode webhook for `https://YOUR_DOMAIN/api/webhooks/razorpay`, subscribe to `payment.captured`, and enter exactly the same webhook secret.
4. Use the Razorpay webhook delivery log to send a test delivery and confirm a 2xx response. The endpoint validates the signature against the untouched raw body and deduplicates `x-razorpay-event-id`.
5. To test independently of the browser callback, complete a Test Mode payment, close the browser checkout immediately, and confirm that the `payment.captured` delivery changes the local payment/order to CAPTURED/PAID.

Online checkout is rejected before local order creation when the three variables are incomplete, so missing gateway configuration never reserves stock and never affects COD. The browser callback verifies its signature, fetches the provider payment, validates ownership, provider order ID, amount, currency and captured state, then invokes the same atomic reconciliation service as the webhook. This makes localhost Test Mode usable without weakening webhook-based browser-independent reconciliation.

## Metrics and assumptions

Orders today uses the Asia/Kolkata calendar day. Monthly revenue sums captured payments on non-cancelled orders, excluding unpaid COD. New leads counts current NEW status. Product prices include tax; delivery is ₹0. PENDING and PAID orders can be cancelled; shipped/delivered cannot.

## Testing

`npm test` runs unit and database suites. Real concurrency/payment suites run only with `TEST_DATABASE_URL`; use a disposable, migrated database because tests clear test tables:

```bash
set TEST_DATABASE_URL=postgresql://...
set TEST_DIRECT_URL=postgresql://...
npm run db:deploy
npm run test:integration
```

Tests cover two simultaneous customers competing for one unit, no negative stock, multi-item rollback, once-only cancellation, capture without browser callback, mismatches, concurrent replay, and delayed capture after cancellation. See [manual testing](docs/MANUAL_TESTING.md). Credential-dependent results are not claimed until actually run.

Audit result on November 28, 2026: 11 unit assertions passed. Real PostgreSQL assertions passed in isolated schema `audit_20261128` for two simultaneous customers competing for one item, multi-item rollback, concurrent/repeated cancellation, concurrent payment reconciliation, amount mismatch rejection, and capture after cancellation. A real Razorpay Test Checkout payment was provider-verified and reconciled through the shared service. A real public webhook delivery has not been observed and is not claimed.

## Vercel + Neon deployment

1. Push to GitHub and create Neon PostgreSQL.
2. Set the direct production URL locally and run `npm run db:deploy`; do not use `db push`.
3. Import into one Vercel project; add `.env.example` values (pooler runtime, direct migrations).
4. Deploy. Build generates Prisma Client but does not migrate or query live data.
5. Explicitly run `npm run db:seed` once with demo variables.
6. Configure Razorpay TEST webhook `https://YOUR_DOMAIN/api/webhooks/razorpay`, event `payment.captured`, and matching secret.
7. Verify login, COD, a TEST payment, webhook logs, cancellation, CRM, roles, and metrics.

Do not auto-run migrations on every preview. No deployment is claimed because Vercel, Neon, and Razorpay access was not supplied. Add verified URLs after deployment.

See the [implementation plan](docs/IMPLEMENTATION_PLAN.md), [assignment answers](docs/assignment-answers.md), and [demo walkthrough](docs/DEMO_WALKTHROUGH.md).

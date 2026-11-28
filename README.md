# Virar Organics

A single full-stack Next.js application for an organic food storefront, administration, inventory-safe ordering, Razorpay TEST payments, and a compact sales CRM. It replaces WhatsApp ordering and spreadsheet follow-ups while addressing overselling stock and losing enquiries.

## Live demo

- **Application:** [virar-organics-eta.vercel.app](https://virar-organics-eta.vercel.app/)
- **Repository:** [vrutansh/Virar-Organics](https://github.com/vrutansh/Virar-Organics)
- **Deployment:** Vercel
- **Database:** Neon PostgreSQL
- **Payments:** Razorpay TEST Mode and Cash on Delivery (COD)

Demo credentials for the Admin, Sales Executive, and Customer accounts are provided in the submission email.

## Stack and architecture

Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS, PostgreSQL/Neon, Prisma 6, Zod, JWT HTTP-only cookies, bcryptjs, Razorpay, and Vitest. Browser pages call Route Handlers; small services own order, payment, and dashboard rules. Prisma uses Neon's pooled URL at runtime and direct URL for migrations.

```mermaid
flowchart LR
  Browser[Next.js customer/admin UI] --> Routes[App Router + Route Handlers]
  Routes --> Auth[JWT session and role checks]
  Routes --> Services[Order, payment and dashboard services]
  Services --> DB[(PostgreSQL via Prisma)]
  Browser --> Razorpay[Razorpay Test Checkout]
  Browser --> Verify[Signed checkout verification]
  Razorpay --> Webhook[Signed payment.captured webhook]
  Verify --> Services
  Webhook --> Services
```

### Architectural decisions

- **Next.js:** A single full-stack application keeps development, deployment, and maintenance straightforward.
- **PostgreSQL:** Relational constraints, transactions, and conditional updates support consistent inventory, orders, and payments.
- **Prisma:** Type-safe database access, versioned migrations, and transaction support.
- **Razorpay webhooks:** Payment reconciliation can continue independently of the customer's browser.
- **Service layer:** Separates business rules from HTTP request handling and allows focused integration testing. Checkout verification and webhook handling share the same payment reconciliation logic.

Microservices, external queues, and additional infrastructure were intentionally avoided because they were unnecessary for the assignment's scope.

### Database relationships

| Entity | Purpose and relationships |
| --- | --- |
| User | Customer or staff account; owns customer orders and authors lead notes. |
| Category | Groups products. |
| Product | Belongs to a category; holds pricing and available stock. Products are soft-deleted. |
| Order | Belongs to a customer; contains order items and one payment. |
| Order item | Stores an immutable snapshot of the purchased item. |
| Payment | Tracks the order's payment and gateway identifiers. |
| Payment event | Records gateway deliveries for idempotent processing. |
| Lead | Tracks bulk enquiries, sales status, notes, and follow-up dates. |
| Lead note | Belongs to a lead and records its author. |

These are the logical entity relationships; the exact models, fields, constraints, and enums are defined in [the Prisma schema](prisma/schema.prisma).

## Engineering validation

The two main engineering requirements are preventing overselling under concurrent checkout and reconciling successful payments without relying on the browser callback.

| Scenario | Result | Verification method |
| --- | --- | --- |
| Two customers competing for the last item | PASS | Real PostgreSQL integration test |
| No negative stock in the last-item scenario | PASS | Real PostgreSQL integration test |
| Multi-item checkout rollback | PASS | Real PostgreSQL integration test |
| Concurrent and repeated cancellation | PASS | Real PostgreSQL integration test |
| Concurrent payment reconciliation | PASS | Real PostgreSQL integration test |
| Payment amount mismatch rejection | PASS | Real PostgreSQL integration test |
| Late payment capture after cancellation | PASS | Real PostgreSQL integration test |
| Live basket operations and checkout | PASS | Manual deployed application test |
| Live COD checkout | PASS | Manual deployed application test |
| Live Razorpay TEST checkout | PASS | Manual deployed application test |
| Actual public Razorpay webhook delivery without the browser callback | NOT VERIFIED | Requires an observed provider delivery and resulting order state |

The database tests were run against an isolated PostgreSQL schema, not the deployed application's data. Successful browser checkout is not evidence of independent webhook delivery. See the Testing section for the recorded audit results and scope.

## Local setup

Prerequisites: Node 24 (Node 22 is also supported), npm, and an isolated PostgreSQL database.

Install dependencies and create the local environment file (PowerShell):

```powershell
npm install
Copy-Item .env.example .env
```

Populate `.env` before running any database commands. Use the Neon pooler for `DATABASE_URL` and the non-pooler URL for `DIRECT_URL`. Keep `sslmode=require`. `JWT_SECRET` needs at least 32 random characters. The explicit seed uses upserts and does not reset the database. Razorpay values may remain blank for COD-only development and produce a clear online-payment error.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL runtime connection |
| `DIRECT_URL` | Direct PostgreSQL connection for migrations |
| `JWT_SECRET` | Session signing secret |
| `RAZORPAY_KEY_ID` | Razorpay TEST key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay TEST key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Secret used to verify webhook signatures |
| `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Admin demo account |
| `DEMO_SALES_EMAIL`, `DEMO_SALES_PASSWORD` | Sales Executive demo account |
| `DEMO_CUSTOMER_EMAIL`, `DEMO_CUSTOMER_PASSWORD` | Customer demo account |
| `TEST_DATABASE_URL`, `TEST_DIRECT_URL` | Isolated database connections for integration testing |

Next.js, Prisma CLI, the seed script, and the seed verification script load the root `.env`. Never commit it. See `.env.example` for placeholders.

After supplying `.env`, initialize and verify the local database without resetting data:

```powershell
npm run db:generate
npm run db:status
npm run db:deploy
npm run db:seed
npm run db:verify-seed
npm run dev
```

Open `http://localhost:3000` (or the port printed by Next.js).

Use `npm run db:migrate` when developing new schema migrations; use `npm run db:deploy` to apply existing migrations to a target database.

Available scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:integration`, `db:generate`, `db:migrate`, `db:deploy`, `db:status`, `db:seed`, `db:sync-demo-users`, and `db:verify-seed`.

If only the designated demo credentials or roles need synchronization, run `npm run db:sync-demo-users`. This command reads the three `DEMO_*` account pairs from the root `.env`, normalizes their email addresses, updates only those exact accounts, and verifies their bcrypt hashes without touching products, stock, orders, customers, or leads.

## Authentication and permissions

The JWT cookie is HTTP-only, SameSite=Lax, Secure in production, and lasts seven days. Mutation routes reject cross-origin cookie requests.

| Role | Access |
| --- | --- |
| CUSTOMER | Shop, checkout, submit enquiries, and view only their own orders. |
| ADMIN | Manage products, inventory, orders, leads, and dashboard metrics. |
| SALES_EXECUTIVE | Manage leads, notes, and follow-ups only. |

The database role is checked on every authenticated request; UI visibility is not authorization.

## Problem 1: Inventory correctness

Checking stock before creating an order is insufficient because two concurrent requests can read the same available quantity.

Checkout aggregates duplicate product IDs, sorts IDs, and starts one PostgreSQL transaction. For each item Prisma issues a conditional atomic decrement (`stock >= quantity`) and checks the affected row count. The transaction also creates the order, immutable snapshots, and payment. Any unavailable item throws HTTP 409 and rolls everything back. Stock is reserved for pending online orders and never deducted at capture.

For two customers competing for the last available unit, only one conditional update can succeed. The other checkout fails without creating a partial order or reducing stock below zero.

Cancellation atomically claims an eligible PENDING/PAID order only when `stockRestoredAt` is null, then restores every item in the same transaction. Concurrent or repeated callers cannot claim twice. Paid cancellation and late capture become `REFUND_REQUIRED`; refunds are manual and out of scope.

## Problem 2: Razorpay TEST reliability

A successful payment must not depend solely on the customer's browser returning to the application.

After local reservation, the backend creates a Razorpay order without holding a DB transaction and persists its unique ID. The browser only opens Checkout; it is not authoritative.

`POST /api/webhooks/razorpay` reads the original body, verifies HMAC-SHA256 with timing-safe comparison, validates captured state, INR currency, amount, and provider order, and processes payment, order, and event atomically. Gateway event and payment IDs are unique. Replays are idempotent, shipped/delivered orders are not regressed, and cancelled orders remain cancelled with refund reconciliation.

The browser callback verifies its signature, fetches the provider payment, validates ownership, provider order ID, amount, currency, and captured state, then invokes the same atomic reconciliation service as the webhook. This makes localhost TEST Mode usable without weakening webhook-based browser-independent reconciliation.

Online checkout is rejected before local order creation when the three Razorpay variables are incomplete, so missing gateway configuration never reserves stock and never affects COD.

Administrators manually cancel abandoned reservations. Automated expiry is a documented production improvement.

### Configure TEST mode

1. In the Razorpay Dashboard, switch to **Test Mode** and generate a Test Key ID and Key Secret.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and a separately chosen `RAZORPAY_WEBHOOK_SECRET` in `.env` and in the Vercel project. Never prefix secret values with `NEXT_PUBLIC_`.
3. After deployment, create a Test Mode webhook for `https://virar-organics-eta.vercel.app/api/webhooks/razorpay` (or the equivalent endpoint for your own deployment), subscribe to `payment.captured`, and enter exactly the same webhook secret.
4. Complete a TEST payment and inspect the Razorpay webhook delivery log for a successful 2xx response. The endpoint validates the signature against the untouched raw body and deduplicates `x-razorpay-event-id`.
5. To verify independence from the browser callback, temporarily block only the application's checkout verification request using browser DevTools, complete a TEST payment, and confirm that the actual `payment.captured` webhook changes the local payment/order to CAPTURED/PAID. Unblock the request after testing. Closing the browser alone may allow the callback to finish first and is not conclusive evidence.
6. If Razorpay offers a retry or replay for that delivery, confirm that repeating it does not duplicate payment processing or reduce stock again.

## Metrics and assumptions

Orders today uses the Asia/Kolkata calendar day. Monthly revenue sums captured payments on non-cancelled orders, excluding unpaid COD. New leads counts current NEW status. Product prices include tax; delivery is ₹0. PENDING and PAID orders can be cancelled; shipped/delivered cannot.

## Testing

Run the standard checks from the repository root:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test` runs unit and database suites. Real concurrency/payment suites run only with `TEST_DATABASE_URL` configured.

### Isolated PostgreSQL integration tests

**Warning:** Integration tests clear test tables. Never point test connection strings at the deployed application's database or schema. Prefer a separate disposable database or Neon branch.

In a new PowerShell session, set both test connections to the same isolated target. Set the normal Prisma connection variables to those same test connections before applying migrations, because Prisma migrations use `DATABASE_URL`/`DIRECT_URL`, not necessarily the `TEST_*` variables.

```powershell
$env:TEST_DATABASE_URL = 'YOUR_ISOLATED_TEST_POOLED_URL'
$env:TEST_DIRECT_URL = 'YOUR_ISOLATED_TEST_DIRECT_URL'
$env:DATABASE_URL = $env:TEST_DATABASE_URL
$env:DIRECT_URL = $env:TEST_DIRECT_URL

npx prisma migrate status
```

Check the reported database and schema before continuing. If the target is not the intended isolated database, stop. Confirm that the project's migration and test configuration respects these environment variables before executing the following commands:

```powershell
npx prisma migrate deploy
npm run test:integration
```

Close this dedicated terminal after testing to discard the temporary environment overrides. Do not run the demo seed against the test database unless explicitly needed.

Tests cover two simultaneous customers competing for one unit, no negative stock, multi-item rollback, once-only cancellation, capture without browser callback, mismatches, concurrent replay, and delayed capture after cancellation. See [manual testing](docs/MANUAL_TESTING.md).

### Recorded audit results — November 28, 2026

- 11 unit assertions passed.
- Real PostgreSQL assertions passed in isolated schema `audit_20261128` for two simultaneous customers competing for one item, multi-item rollback, concurrent/repeated cancellation, concurrent payment reconciliation, amount mismatch rejection, and capture after cancellation.
- A real Razorpay TEST Checkout payment was provider-verified and reconciled through the shared service.
- Customer basket operations, COD checkout, and Razorpay TEST payments were manually verified on the deployed application.
- A real public Razorpay webhook delivery has not been observed in the recorded verification results and is not claimed as verified.

Automated reconciliation tests and manual checkout tests are distinct from observing an actual provider webhook delivered to the deployed endpoint. Credential-dependent results are not claimed until actually run.

## Vercel + Neon deployment

The application is deployed on Vercel with Neon PostgreSQL and Razorpay TEST Mode.

**Live URL:** https://virar-organics-eta.vercel.app/

To reproduce the deployment:

1. Push to GitHub and create a Neon PostgreSQL database.
2. Configure the target database's pooled `DATABASE_URL` and direct `DIRECT_URL` locally and run `npm run db:deploy` after confirming the target. Do not use `db push` for production migrations.
3. Import the repository into one Vercel project and add the environment variables from `.env.example` (pooler for runtime, direct URL for migrations).
4. Deploy. The build generates Prisma Client but does not migrate or query live data.
5. For a new demo database, explicitly run `npm run db:seed` once with the demo variables and verify with `npm run db:verify-seed`. Do not reseed an existing deployed database unnecessarily.
6. Configure the Razorpay TEST webhook at `/api/webhooks/razorpay`, event `payment.captured`, with the matching secret.
7. Verify login, COD, a TEST payment, webhook logs, cancellation, CRM, roles, and metrics.

Do not auto-run migrations on every preview. Redeploy after changing Vercel environment variables when required.

## Limitations and future improvements

- Abandoned online-payment reservations currently require manual cancellation. Automated expiry and reconciliation would reduce the need for manual intervention.
- Refunds require manual reconciliation; automated refunds are outside the assignment's scope.
- For a commercial release, additional end-to-end tests, sustained load testing, structured monitoring, alerting, and operational security hardening would be valuable.

The outstanding live verification is an observed Razorpay webhook delivery that reconciles payment independently of the browser callback.

## Additional documentation

- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Manual testing](docs/MANUAL_TESTING.md)
- [Written assignment answers](docs/assignment-answers.md)
- [Demo walkthrough](docs/DEMO_WALKTHROUGH.md)

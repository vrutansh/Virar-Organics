# Virar Organics Implementation Plan

## Scope and decisions

- One Next.js App Router application for storefront, APIs, admin, and CRM.
- PostgreSQL on Neon via Prisma 6; pooled `DATABASE_URL` for runtime and direct `DIRECT_URL` for migrations.
- JWT session in an HTTP-only, SameSite=Lax cookie. All permissions are enforced in route handlers and services.
- Integer paise for money; stock is reserved atomically when an order is created.
- COD and Razorpay share the same order service. Payment status remains independent from fulfilment status.
- Products are soft-deleted. Order items retain product-name and price snapshots.
- Asia/Kolkata calendar boundaries are converted to UTC before database queries.
- Taxes and delivery are included in displayed product prices; delivery charge is zero for this assignment.

## Database design

`User` owns orders and authored lead notes. `Category` has products. `Order` has immutable address fields,
items, one payment record, and payment events. `Lead` has notes and optional follow-up time. Unique checkout
request IDs, gateway IDs, and webhook event IDs provide idempotency. Check constraints protect stock, quantities,
prices, and totals at the database level.

## Phases

- [x] Phase 0: requirements audit, framework scaffold, schema, migration, environment contract.
- [x] Phase 1: authentication, authorization, catalogue, product detail.
- [x] Phase 2: cart, checkout, atomic inventory, order history, cancellation, concurrency tests.
- [x] Phase 3: Razorpay order creation, Checkout, signed webhook, idempotent payment tests.
- [x] Phase 4: dashboard, product/order administration, enquiry form, CRM and role restrictions.
- [x] Phase 5: seed data, integration/security tests, build, deployment documentation.
- [x] Phase 6: UI consistency, written answers, demo walkthrough, acceptance review.

## Acceptance gates

Each phase must pass relevant Vitest tests plus `npm run typecheck` and `npm run lint`. Final acceptance additionally
requires `npm run build`, committed migrations, repeatable non-destructive seed data, a complete `.env.example`,
and honest documentation of credential-dependent checks that could not be run locally.


# Five-minute demo walkthrough

1. **Store (60s):** Search/filter the catalogue, open a product, add it to the persistent cart, register/login, and place a COD order. Show server-calculated totals and My Orders.
2. **Admin (60s):** Log in as admin, show Asia/Kolkata dashboard metrics, add a product, progress an order, and cancel a pending order to restore stock.
3. **CRM (45s):** Submit the public bulk form, show the NEW lead, change status/follow-up, add an authored note, and open today's follow-ups.
4. **Permissions (30s):** Log in as sales executive and show the leads-only workspace; demonstrate a direct product/order API request returns 403.
5. **Reliability (60s):** Show `orders.ts` and the integration test: 20 simultaneous requests compete for one item through conditional updates in one transaction; cancellation claims once before restoration.
6. **Payments/deployment (45s):** Show raw-body HMAC verification, event/payment uniqueness, delayed-capture reconciliation, then explain the single Vercel project, Neon pooled/direct URLs, explicit migrations, and environment variables.


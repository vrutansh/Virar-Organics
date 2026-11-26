# Manual acceptance checklist

- [ ] Register, login, logout; public registration always creates CUSTOMER.
- [ ] Search catalogue, view detail, update persistent cart, and block excess quantities.
- [ ] Complete COD checkout; configured Razorpay TEST checkout opens and webhook captures without browser callback.
- [ ] My Orders excludes other customers' orders; manipulated prices do not change server total.
- [ ] Bulk enquiry becomes a NEW lead.
- [ ] Admin product CRUD, stock, order progression/cancellation, lead notes and follow-ups persist.
- [ ] Sales executive gets 403 from product, order, and dashboard endpoints.
- [ ] Dashboard day/month boundaries are correct for Asia/Kolkata and unpaid COD is excluded.
- [ ] Invalid webhook signature and mismatched gateway data are rejected; replay is idempotent.
- [ ] Run clean install, migrate isolated database, seed, lint, typecheck, tests, and production build.

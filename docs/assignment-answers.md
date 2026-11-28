# Assignment answers

## A. Domain, hosting, and email deliverability

Confirm which provider is authoritative for DNS, then configure Hostinger's exact MX records there and remove conflicting MX records. Publish a single valid SPF record authorizing every legitimate sender, enable DKIM in Hostinger and add its selector record, then add DMARC initially with reporting (`p=none`) before tightening enforcement. Wait for DNS propagation and verify MX/SPF/DKIM/DMARC with independent DNS tools. Send a message to Gmail/Outlook and inspect authentication results in its headers. Also check reverse DNS and HELO alignment where Hostinger controls them, avoid spam-like content/list practices, and review domain/IP reputation and blocklists.

## B. 502 Bad Gateway during a sale

First confirm scope, timestamp, affected URLs, and whether the CDN/Vercel and database providers report incidents. Preserve evidence, then inspect platform function logs and request IDs for timeouts, crashes, connection failures, or rate limits. Check upstream availability, Neon connectivity/pool saturation, function duration, memory and traffic/resource graphs. Compare the failure with recent deployments and configuration changes. Restore service using the safest targeted action—rollback the bad deployment, correct configuration, or reduce an overloaded query—then verify checkout and health from multiple locations. Monitor error rate after recovery and document the timeline, root cause, customer impact, and preventive work.

## C. Not finished and improvements with more time

The required application is complete and the core inventory and payment paths have been exercised against real PostgreSQL. Customer Razorpay Test Checkout was completed and reconciled, while synthetic signed webhook tests cover browser-independent capture and replay through the actual route handler. Vercel deployment and a real public Razorpay webhook delivery remain manual post-deployment checks. With more time I would add broader browser automation, automated expiry for abandoned online-payment reservations, and provider-driven refund processing; these are intentionally outside the assignment scope. I would also review the one non-synthetic lead with the owner before any approved cleanup.


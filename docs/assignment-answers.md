# Assignment answers

## A. Domain, hosting, and email deliverability

Confirm which provider is authoritative for DNS, then configure Hostinger's exact MX records there and remove conflicting MX records. Publish a single valid SPF record authorizing every legitimate sender, enable DKIM in Hostinger and add its selector record, then add DMARC initially with reporting (`p=none`) before tightening enforcement. Wait for DNS propagation and verify MX/SPF/DKIM/DMARC with independent DNS tools. Send a message to Gmail/Outlook and inspect authentication results in its headers. Also check reverse DNS and HELO alignment where Hostinger controls them, avoid spam-like content/list practices, and review domain/IP reputation and blocklists.

## B. 502 Bad Gateway during a sale

First confirm scope, timestamp, affected URLs, and whether the CDN/Vercel and database providers report incidents. Preserve evidence, then inspect platform function logs and request IDs for timeouts, crashes, connection failures, or rate limits. Check upstream availability, Neon connectivity/pool saturation, function duration, memory and traffic/resource graphs. Compare the failure with recent deployments and configuration changes. Restore service using the safest targeted action—rollback the bad deployment, correct configuration, or reduce an overloaded query—then verify checkout and health from multiple locations. Monitor error rate after recovery and document the timeline, root cause, customer impact, and preventive work.

## C. Not finished and improvements with more time

The implementation is complete in source, but a live Neon database, real Razorpay TEST credentials, webhook delivery, and Vercel deployment could not be verified without account access. The real-PostgreSQL integration tests are included and intentionally skip unless `TEST_DATABASE_URL` is supplied; they must be run against an isolated migrated test database before submission. With more time I would add browser-level acceptance tests, improve admin product editing (the API supports it, while the current UI focuses on add/delete), add image-specific product photography, and run an observed end-to-end Razorpay TEST payment. In production I would also add a scheduled reservation-expiry mechanism, which is deliberately out of scope here.


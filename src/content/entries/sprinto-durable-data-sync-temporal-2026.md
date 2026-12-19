---
title: How we built durable, terabyte-scale data sync with Temporal
url: https://temporal.io/blog/how-we-built-durable-terabyte-scale-data-sync-with-temporal
archiveUrl: https://web.archive.org/web/20261219190019/https://temporal.io/blog/how-we-built-durable-terabyte-scale-data-sync-with-temporal
company: Sprinto
publishedAt: 2026-12-17
addedAt: 2026-12-17
kind: migration
domains: [infra, data, languages]
tags: [temporal, workflows, job-queues, retries, nodejs, ndjson]
difficulty: intermediate
tldr: Sprinto moved hours-long integration syncs from a Redis job queue to Temporal, then worked through each limit that appeared, from heartbeat timeouts to V8's string limit and deploys that kept killing long tasks.
---

Sprinto, a compliance automation platform, pulls customers' data from more than 300 integrations into a database now over 3 TB. Each sync fetches from a vendor's API, converts the data, writes it to Postgres and runs compliance checks. They ran as single BullMQ jobs, which was fine while syncs took minutes. Once the largest took hours, a failure gave no clue which stage broke, a retry started from the first API call again, and jobs killed mid-run by a deploy sometimes left no record at all.

The team rebuilt sync on Temporal, starting with one Activity per stage so a failure retries only that stage. Stage outputs pass through S3, with only the key handed on, which keeps customer data out of Temporal; the database stage runs in a transaction so a retry starts clean. Errors were split into retryable ones, such as a vendor's brief 503, and ones needing the customer, such as a 401 after a token rotation. New limits then appeared one by one. Large transfers overran the two-minute heartbeat, so outputs were gzipped. Parsing whole files then hit V8's maximum string length, so outputs became newline-delimited JSON, and later each stage streamed records instead of loading them all, which also exposed a sync making 257,000 queries that bulk writes cut to about 1,500.

Heavy customers were moved to their own task queues on larger workers, scheduled syncs got a random start delay across 30 minutes instead of all starting at once, and a rate limiter honours each vendor's limits. Deploys every 30 minutes kept cancelling hour-long fetches, which could fail three times despite nothing being wrong, so fetches were split into one Activity per kind of API call. Sprinto reports failure rates falling about 2.5 points a month during the migration, and about 19% of syncs now recover from transient failures. The post is a customer story on Temporal's blog and ends by promoting its product.

## Key lessons

- Give each stage of a long job its own retry boundary so a late failure doesn't repeat hours of finished work.
- Separate errors a retry can fix from ones that need a person, and stop immediately on the second kind.
- Stream large data between stages; whole-document JSON eventually hits limits that more memory can't fix.
- Keep individual tasks shorter than your deploy interval, or frequent deploys will keep killing them.
- Spread scheduled jobs over a window and route the heaviest customers to separately sized workers.

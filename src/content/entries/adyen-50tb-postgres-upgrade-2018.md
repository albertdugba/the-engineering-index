---
title: Updating a 50 terabyte PostgreSQL database
url: https://www.adyen.com/knowledge-hub/updating-a-50-terabyte-postgresql-database
company: Adyen
publishedAt: 2018-03-14
addedAt: 2026-12-07
kind: migration
domains: [fintech, databases]
tags: [postgres, upgrades, storage-snapshots, payments, maintenance]
difficulty: intermediate
tldr: How payments company Adyen upgrades a 50 TB Postgres cluster in minutes of downtime, using pg_upgrade and storage snapshots instead of days of replication.
---

Adyen processes payments, so its databases can't be offline for long. By 2018 its main PostgreSQL cluster had grown from under 10 TB to 50 TB, handling more than 5,000 transactions a second, with one primary and at least three replicas across data centres.

The old upgrade method used logical replication and took replicas out one at a time. At 10 TB it already took days; at 50 TB it was untenable. The new method runs pg_upgrade on the primary, takes a storage-level snapshot, copies the snapshot to the replicas and reattaches them. Traffic only returns once at least two replicas are up to date. The core steps take minutes each, with about a day of preparation in total.

Two design choices make it work: the application can pause and queue database traffic during maintenance without failing payments, and the storage system's snapshots provide both a fast copy and a rollback point. Each step is automated and rehearsed before the real run.

## Key lessons

- Design the application so database traffic can be paused and queued during maintenance.
- Storage snapshots can turn a multi-day copy into minutes and give you a rollback point.
- Keep a minimum level of redundancy before letting traffic back in.
- Automate and rehearse big upgrades before running them on production.

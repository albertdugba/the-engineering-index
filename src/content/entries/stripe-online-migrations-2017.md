---
title: Online migrations at scale
url: https://stripe.com/blog/online-migrations
archiveUrl: https://web.archive.org/web/20261118011514/https://stripe.com/blog/online-migrations
lastChecked: 2026-12-07
company: Stripe
publishedAt: 2017-02-02
addedAt: 2026-12-07
kind: migration
domains: [fintech, data]
tags: [dual-writes, schema-migration, zero-downtime, hadoop, scientist]
difficulty: intermediate
tldr: The four-step dual-write pattern for moving millions of records between data models without downtime, using a real Stripe migration as the example.
---

Stripe walks through moving subscription data to a new data model while the API stays live. The pattern has four steps: dual-write to the old and new tables, switch reads to the new table, switch writes to the new table only, then remove the old data and code.

The useful part is in the details. Backfilling millions of existing records ran as an offline job on database snapshots in Hadoop, so it didn't load production. Before switching reads, GitHub's Scientist library ran the old and new code paths side by side and reported any differences. Each step can be checked and rolled back on its own.

## Key lessons

- Break big migrations into small, reversible steps you can verify independently.
- Do heavy backfills offline, away from production databases.
- Compare old and new read paths on real traffic before trusting the new one.
- Don't forget the last step: removing old code and data is part of the migration.

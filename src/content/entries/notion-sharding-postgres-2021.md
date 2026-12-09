---
title: "Herding elephants: lessons learned from sharding Postgres at Notion"
url: https://www.notion.com/blog/sharding-postgres-at-notion
archiveUrl: https://web.archive.org/web/20261101125153/https://www.notion.com/blog/sharding-postgres-at-notion
company: Notion
publishedAt: 2021-10-06
addedAt: 2026-12-07
kind: migration
domains: [databases]
tags: [postgres, sharding, migrations, dual-writes, dark-reads]
difficulty: deep-dive
tldr: How Notion split its single Postgres database into 480 shards by workspace, migrating with double writes, backfills and dark reads, and what it would do differently.
---

By 2020 Notion's single Postgres database was struggling. Vacuum stalled, and transaction ID wraparound (see Sentry's write-up) was a real risk. The team decided to shard in the application rather than adopt Citus or Vitess, so it kept control over where data lived.

Everything reachable from the core "block" table was partitioned by workspace, since every block belongs to one workspace and most queries stay inside one. The plan: 480 logical shards over 32 physical databases. 480 divides evenly in many ways, so the fleet can grow to 40 or 48 machines without splitting shards. Each shard is its own Postgres schema, and routing lives entirely in application code.

The migration followed a careful pattern: write to both old and new databases through an audit log, backfill history (about three days on a 96-CPU machine), verify by sampling, then serve "dark reads" from the new shards and compare results before switching over. A reverse audit log was ready for rollback. The cutover needed a five-minute maintenance window. In hindsight, the team says it should have sharded earlier and aimed for zero downtime.

## Key lessons

- Shard before the database is in trouble; waiting limits your options.
- Choose a shard count with many divisors so you can add machines in even steps.
- Double writes, backfill, verification and dark reads make a big migration safe.
- Have different people write the migration code and the verification code.

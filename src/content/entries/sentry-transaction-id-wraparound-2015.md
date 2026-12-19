---
title: Transaction ID wraparound in Postgres
seoTitle: Sentry Postgres transaction ID wraparound
url: https://blog.sentry.io/transaction-id-wraparound-in-postgres/
archiveUrl: https://web.archive.org/web/20261102235007/https://blog.sentry.io/transaction-id-wraparound-in-postgres/
company: Sentry
publishedAt: 2015-07-23
addedAt: 2026-12-07
kind: incident
domains: [databases, ops-sre]
tags: [postgres, vacuum, transaction-ids, databases]
difficulty: intermediate
tldr: Sentry's Postgres database stopped accepting writes for most of a working day when it ran out of transaction IDs, a classic trap for busy Postgres databases.
incident:
  date: 2015-07-20
  duration: most of a US working day
  severity: major
  rootCause: On a write-heavy Postgres primary, autovacuum fell behind on one huge table, so the database approached transaction ID wraparound and stopped accepting writes to protect itself.
  impact: Hosted Sentry was down for most of the day, with writes blocked and a backlog of events building up.
---

Postgres numbers every transaction with a 32-bit ID, about 2 billion before it wraps. Vacuuming "freezes" old rows so IDs can be safely reused. If vacuum falls too far behind, Postgres refuses new writes rather than risk corrupting data. On 20 July 2015, that's what happened to Sentry.

Sentry is extremely write-heavy and had tuned autovacuum, but not enough. When the database went read-only, the team waited hours for vacuums to finish, then discovered that one huge table mapping events to rollups still hadn't been vacuumed. They chose to truncate it, losing data used only by non-critical features, and service was back five minutes later.

Afterwards they moved the primary to bigger hardware and made autovacuum much more aggressive: more workers, no cost delay, earlier freezing. The post lists the settings. The longer-term fix was splitting data across several databases. Notion's sharding post later cites the same risk as a reason to shard.

## Key lessons

- On busy Postgres databases, watch transaction ID age per table, not just overall health.
- Never let autovacuum be starved; tune it for your write volume.
- Know in advance which data you could sacrifice in an emergency.
- One giant table is a risk of its own; splitting data limits how bad this can get.

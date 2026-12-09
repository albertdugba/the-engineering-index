---
title: Why Uber Engineering switched from Postgres to MySQL
url: https://www.uber.com/blog/postgres-to-mysql-migration/
archiveUrl: https://web.archive.org/web/20260129012610/https://www.uber.com/blog/postgres-to-mysql-migration/
lastChecked: 2026-12-07
company: Uber
publishedAt: 2016-07-26
addedAt: 2026-12-07
kind: migration
domains: [databases, infra]
tags: [postgresql, mysql, write-amplification, replication, schemaless]
difficulty: deep-dive
tldr: A detailed look at Postgres internals, and why write amplification, physical replication and painful upgrades pushed Uber to MySQL.
---

Uber's early backend was a Python monolith on Postgres. As it grew, the team ran into what they saw as structural limits in how Postgres stores and replicates data, and moved much of its storage to Schemaless, its own sharding layer built on MySQL.

Most of the post is an explanation of on-disk structures. Because Postgres indexes point to the physical location of each row version, updating one field can mean writing to every index, which multiplies writes. Physical replication sends those changes across the network too, and makes replicating between major versions impractical, so upgrades are hard. The post compares each point with MySQL's InnoDB design. It drew strong responses from the Postgres community, and reading those alongside it is worthwhile.

## Key lessons

- Database internals matter at scale: understand how your engine stores rows and indexes.
- Pick a database for your actual workload; update-heavy tables with many indexes behave very differently.
- How you'll upgrade is part of choosing a database, not an afterthought.
- Read the critiques too; trade-offs that hurt one company may not apply to you.

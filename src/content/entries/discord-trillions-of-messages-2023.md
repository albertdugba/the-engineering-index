---
title: How Discord stores trillions of messages
url: https://discord.com/blog/how-discord-stores-trillions-of-messages
archiveUrl: https://web.archive.org/web/20261207082217/https://discord.com/blog/how-discord-stores-trillions-of-messages
lastChecked: 2026-12-07
company: Discord
publishedAt: 2023-03-06
addedAt: 2026-12-07
kind: migration
domains: [databases, infra, languages]
tags: [cassandra, scylladb, rust, hot-partitions, request-coalescing]
difficulty: intermediate
featured: true
tldr: Discord moved its message store from 177 Cassandra nodes to 72 ScyllaDB nodes, after adding a Rust data-services layer to tame hot partitions.
---

By 2022 Discord's main message database ran on 177 Cassandra nodes holding trillions of messages, and it was a constant source of on-call pages. Popular servers created "hot partitions" where heavy concurrent reads slowed everything, and garbage-collection pauses and maintenance work made latency unpredictable.

Before switching databases, Discord built data services in Rust between its API and the database. Their key feature is request coalescing: when many users ask for the same data at once, the database is queried only once. Then came the migration itself to ScyllaDB, a Cassandra-compatible database written in C++, where an off-the-shelf migrator was too slow and the team rewrote it in Rust on top of its data-services library. The result was fewer, larger nodes and much better tail latency.

## Key lessons

- Fix access patterns as well as storage: coalescing requests protected the database whichever engine sat underneath.
- Operational toil (pages, maintenance, repairs) is a legitimate reason to change databases.
- A compatible replacement makes a migration far less risky than a full data-model rewrite.
- Measure tail latency, not just averages, when comparing systems.

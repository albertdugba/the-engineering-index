---
title: How Figma's databases team lived to tell the scale
url: https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/
archiveUrl: https://web.archive.org/web/20261116093851/https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/
lastChecked: 2026-12-07
company: Figma
publishedAt: 2024-03-14
addedAt: 2026-12-07
kind: migration
domains: [databases, infra]
tags: [postgresql, sharding, rds, query-proxy, scaling]
difficulty: deep-dive
tldr: Figma's nine-month journey to horizontally shard its Postgres stack, with a query-routing proxy and a split between logical and physical shards.
---

Figma had already split its Postgres database vertically, moving groups of tables onto their own databases, and that bought time. But its largest tables were still growing too fast for a single machine, so the team built horizontal sharding into its existing Postgres stack instead of switching to a different database.

Two ideas stand out. A DBProxy service intercepts the application's SQL and routes each query to the right shard. And "logical" sharding, done at the application layer using Postgres views, is separated from "physical" sharding, so they could roll out the new routing safely before doing the riskier physical failover. They deliberately supported only a subset of SQL (for example, no atomic cross-shard transactions) to keep it manageable. Sharding the first table took about nine months.

## Key lessons

- Vertical partitioning is a cheap, effective first step before horizontal sharding.
- Separate the logical change from the physical one so you can test routing before moving data.
- Supporting a restricted subset of SQL can make sharding far more achievable.
- Group related tables on the same shard key so most queries stay on one shard.

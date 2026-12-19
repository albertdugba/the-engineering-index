---
title: Slack's Incident on 2-22-22
seoTitle: Slack outage
url: https://slack.engineering/slacks-incident-on-2-22-22/
archiveUrl: https://web.archive.org/web/20261105011322/https://slack.engineering/slacks-incident-on-2-22-22/
company: Slack
publishedAt: 2022-04-26
addedAt: 2026-12-08
kind: postmortem
domains: [databases, ops-sre, infra]
tags: [caching, memcached, consul, cascading-failure, vitess, scatter-query]
difficulty: deep-dive
tldr: A routine Consul upgrade emptied part of Slack's cache at peak time, and an expensive query that hit every database shard turned the misses into a cascading failure.
incident:
  date: 2022-02-22
  severity: major
  rootCause: Restarting Consul agents caused cache nodes to be replaced with empty ones, and a scatter query sent to every shard on each cache miss overloaded the database so the cache could never refill.
  impact: Many users could not connect to Slack or load the app during the US morning.
---

Slack upgrades the Consul agents on its servers in steps. Two earlier steps had gone fine, but the third, on the morning of 22 February, removed a quarter of the memcached nodes from service discovery, and Slack's cache control plane promptly replaced them with fresh, empty nodes. The cache hit rate fell just as traffic peaked.

The real damage came from one query. When a client starts up, it fetches the members of group DMs, and that query was sharded by user, so a cache miss had to ask every database shard. With many misses at once, database load grew faster than linearly, queries timed out before they could refill the cache, and client retries added more load. Throttling client starts helped but was hard to tune. The fix was to change the query so it read only the missing data, from replicas, which finally let the caches warm back up.

## Key lessons

- A cache in front of a database is part of your capacity; losing it at peak can be an outage on its own.
- Find queries that fan out to every shard and reshard or rewrite them before they meet a cold cache.
- Efficient automation can make things worse: replacing nodes quickly also empties the cache quickly.
- When throttling to recover, raise limits in small steps, since overshooting restarts the collapse.

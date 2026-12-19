---
title: Postmortem of service outage at 3.4M CCU
seoTitle: Fortnite outage at 3.4M concurrent users
url: https://www.fortnite.com/news/postmortem-of-service-outage-at-3-4m-ccu
archiveUrl: https://web.archive.org/web/20261021170310/https://www.fortnite.com/news/postmortem-of-service-outage-at-3-4m-ccu
company: Epic Games
publishedAt: 2018-02-08
addedAt: 2026-12-07
kind: postmortem
domains: [infra, databases, ops-sre]
tags: [gaming, scaling, mongodb, nginx, memcached, xmpp]
difficulty: intermediate
tldr: Fortnite's sudden growth to 3.4 million concurrent players caused six incidents in one weekend; Epic explains each one, from database write queues to a saturated proxy.
incident:
  date: 2018-02-03
  duration: six incidents over a weekend; the account service was down for nearly two hours
  severity: major
  rootCause: Load far beyond expectations exposed several bottlenecks at once, including queued writes on a MongoDB shard, connection-pool starvation, and an Nginx proxy saturated by a failing Memcached layer.
  impact: Partial and total outages of matchmaking, sign-in and social features over the weekend of 3 and 4 February 2018.
---

In early 2018 Fortnite grew faster than anyone at Epic expected, reaching 3.4 million players online at once. That weekend produced six separate incidents, and Epic wrote up each one with real numbers: a rare look inside a game's backend under extreme load.

The game's profile service handled 124,000 requests a second at peak, backed by nine MongoDB shards. The shard holding matchmaking data started queuing writes until operations took 40 seconds, forcing manual failovers several times an hour. A thread-pool "fix" that was meant to improve performance starved database connections in production, something that only appeared at full load. The account service went down for nearly two hours when Memcached struggled and the Nginx proxy in front of it ran out of worker threads. Health checks then failed and the load balancer pulled every node out of rotation. The chat and presence service had its own trouble too.

Each section ends with concrete next steps: routing traffic around the proxy, adding capacity, and rethinking sharding.

## Key lessons

- Some problems only show up at peak production load; pre-production tests won't find them.
- A helper layer (proxy plus cache) can take down the service it was meant to protect.
- Failing health checks under load can make a load balancer turn partial trouble into full downtime.
- Writing up every incident, even in a crisis weekend, gives the team a clear list of fixes.

---
title: Cloudflare outage on June 21, 2022
seoTitle: Cloudflare BGP outage
url: https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022/
archiveUrl: https://web.archive.org/web/20260922124954/https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022/
company: Cloudflare
publishedAt: 2022-06-21
addedAt: 2026-12-08
kind: postmortem
domains: [networking, ops-sre]
tags: [bgp, network-config, staged-rollout, change-management]
difficulty: intermediate
tldr: A reordered BGP policy withdrew the routes for Cloudflare's 19 busiest data centers, which were only 4% of locations but carried half of all requests.
incident:
  date: 2022-06-21
  duration: about 1 hour 15 minutes
  severity: critical
  rootCause: A change to standardise BGP communities reordered policy terms on spine routers so that site-local prefixes fell below a reject-everything term and were withdrawn.
  impact: 19 data centers, including Amsterdam, Ashburn, Frankfurt, London, Singapore and Tokyo, went offline, affecting about 50% of Cloudflare's HTTP requests.
---

Cloudflare had been moving its busiest locations to a new, more resilient design with an extra routing layer. The outage happened in exactly those locations. Engineers rolled out a change to how routers advertised address prefixes, and in reordering the policy, the terms that announced each site's own prefixes ended up after a term that rejects everything else. The sites stopped advertising themselves, so traffic could not reach them, and servers inside them could not reach each other.

The rollout was staged, but the new-architecture sites only appeared in the last step, so the earlier steps proved nothing about them. Engineers had to use out-of-band access to reach the affected routers. Once they found the cause, recovery still took about 45 minutes, partly because engineers working in parallel reverted each other's reverts.

## Key lessons

- A staged rollout only protects you if the early stages include the kind of system that will break.
- Order-dependent configuration, like policy terms that stop at the first match, needs tooling that catches dangerous reordering.
- Automatic rollback when a change isn't confirmed, like a commit-confirm, shortens recovery when you cut off your own access.
- Coordinate who is changing what during an incident, so fixes don't undo each other.

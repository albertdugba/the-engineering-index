---
title: Cloudflare service outage June 12, 2025
seoTitle: Cloudflare Workers KV outage
url: https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/
archiveUrl: https://web.archive.org/web/20261204055337/https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/
company: Cloudflare
publishedAt: 2025-06-12
addedAt: 2026-12-08
kind: postmortem
domains: [cloud, infra, ops-sre]
tags: [dependencies, third-party, key-value-store, blast-radius, cascading-failure]
difficulty: intermediate
tldr: Workers KV depended on a single third-party storage provider, so when that provider went down, KV failed and took Access, WARP, Workers AI and more with it.
incident:
  date: 2025-06-12
  duration: about 2.5 hours
  severity: critical
  rootCause: Workers KV kept its source of truth in one central store hosted by a third-party cloud provider, and a gap in redundancy during a backend migration left no fallback when that provider failed.
  impact: About 90% of KV requests failed, identity logins through Access failed entirely, WARP could not register clients, and Workers AI, Stream, Images, Pages builds and Turnstile were badly degraded.
---

Workers KV is a building block that many other Cloudflare products use for configuration and state. Its central data store ran on a third-party cloud provider, and when that provider had an outage of its own, KV's cache misses could no longer be served. Because so much depended on KV, the failure spread quickly: Access could not complete logins, Gateway and WARP could not connect new devices, and products from Workers AI to Turnstile broke in different ways.

Cloudflare had been moving KV's backend onto its own infrastructure, including R2, but the move wasn't finished and the redundancy had a gap. During the incident, teams shed load from KV and used kill switches to keep some services usable, such as making Turnstile fail open, which had its own side effects. Recovery also needed care, since a flood of cache refills could knock KV over again.

## Key lessons

- Map which of your core services sit on a single external provider, especially the ones everything else depends on.
- A migration in progress can leave you less redundant than both the old and new designs.
- Kill switches let you choose how a product fails, but each choice has trade-offs worth deciding in advance.
- Bring dependencies back gradually after an outage, so refilling caches doesn't cause a second one.

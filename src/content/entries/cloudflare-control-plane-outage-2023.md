---
title: Post mortem on the Cloudflare Control Plane and Analytics Outage
seoTitle: Cloudflare control plane and analytics outage
url: https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/
archiveUrl: https://web.archive.org/web/20261205150849/https://blog.cloudflare.com/post-mortem-on-cloudflare-control-plane-and-analytics-outage/
company: Cloudflare
publishedAt: 2023-11-04
addedAt: 2026-12-08
kind: postmortem
domains: [ops-sre, infra, cloud]
tags: [data-center, power-failure, disaster-recovery, dependencies, control-plane]
difficulty: deep-dive
tldr: A power failure at one Oregon data center took down Cloudflare's dashboard, API and analytics for almost two days, because key services quietly depended on that one site.
incident:
  date: 2023-11-02
  duration: about 40 hours 41 minutes until full restoration
  severity: major
  rootCause: Services in the high-availability cluster had hard dependencies on systems such as Kafka and ClickHouse that only ran in the failed facility, and a full loss of that facility had never been tested.
  impact: Customers could not use the dashboard or API to make changes, analytics were unavailable, and some logs were permanently lost, while traffic through the network kept flowing.
---

Cloudflare's control plane ran across three data centers near Hillsboro, Oregon, designed so it could lose any one of them. On 2 November one facility lost utility power, switched to generators without telling Cloudflare, and then lost the generators too after a fault in a transformer. The batteries lasted only minutes and the facility went fully dark.

The design should have coped, but it didn't. New products and some core services had been built with hard dependencies on services that only ran in that one facility, and nobody had ever tested turning the whole facility off. Cloudflare failed the control plane over to its disaster recovery site in Europe, which brought most of it back within hours. Full recovery took far longer, because rebuilding the failed facility's servers was slow and largely manual, and a thundering herd of retried API calls had to be rate limited.

## Key lessons

- A high-availability design is only as good as its least careful dependency; audit what actually runs where.
- Test losing an entire facility, not just individual machines, or you won't find hidden single points of failure.
- Plan for the time it takes to rebuild infrastructure from scratch, since it can dwarf the outage itself.
- Don't assume a facility operator will tell you when they are running on backup power.

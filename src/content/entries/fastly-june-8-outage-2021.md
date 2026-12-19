---
title: Summary of June 8 outage
seoTitle: Fastly global CDN outage
url: https://www.fastly.com/blog/summary-of-june-8-outage
archiveUrl: https://web.archive.org/web/20261122041741/https://www.fastly.com/blog/summary-of-june-8-outage
company: Fastly
publishedAt: 2021-06-08
addedAt: 2026-12-07
kind: incident
domains: [networking, cloud]
tags: [cdn, latent-bug, config-change, edge]
difficulty: intro
tldr: One customer's valid settings change triggered a dormant bug and took 85% of Fastly's network down, briefly breaking big chunks of the web.
incident:
  date: 2021-06-08
  duration: about 49 minutes to 95% recovery; mitigated within 3 hours
  severity: critical
  rootCause: A software bug shipped in a May 12 deployment, triggered weeks later by a specific but valid customer configuration change.
  impact: 85% of Fastly's network returned errors, taking down many major news, government and commerce sites worldwide.
---

On 8 June 2021, a large part of the web went down for about an hour: news sites, government portals, shops. All were behind Fastly's CDN. Fastly published this short summary the same day.

A deployment on 12 May had introduced a bug that only triggered under a particular configuration. On 8 June a customer pushed a perfectly valid settings change that met those conditions, and 85% of the network started returning errors. Monitoring caught it within a minute, the cause was found about 40 minutes in, and 95% of the network was back within 49 minutes. The permanent fix shipped that afternoon.

It's short and doesn't go deep technically, but it's a clear example of a latent bug: code that sat harmlessly in production for weeks until the right input arrived. Fastly commits to finding out why testing missed it and to speeding up recovery.

## Key lessons

- A bug can ship weeks before it fires; the triggering change may be entirely innocent.
- When one customer's configuration can affect everyone, isolate customers from each other.
- Fast detection and a quick, honest public summary limit the damage and build trust.

---
title: More details about the October 4 outage
seoTitle: Facebook, Instagram and WhatsApp outage
url: https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
archiveUrl: https://web.archive.org/web/20261201093107/https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
lastChecked: 2026-12-07
company: Meta
publishedAt: 2021-10-05
addedAt: 2026-12-07
kind: incident
domains: [networking, infra]
tags: [bgp, dns, backbone, maintenance, audit-tool]
difficulty: intro
tldr: A maintenance command took down Facebook's entire backbone, and its DNS servers then withdrew themselves from the internet.
incident:
  date: 2021-10-04
  severity: critical
  rootCause: A backbone maintenance command disconnected all data centres; a bug in the audit tool failed to block it.
  impact: Facebook, Instagram, WhatsApp and internal tools were unreachable worldwide for hours.
---

During routine maintenance on Facebook's global backbone network, a command meant to assess capacity instead took down all backbone connections. A tool that should have audited and blocked the command had a bug and let it through.

With data centres disconnected, Facebook's DNS servers did exactly what they were designed to do when they can't reach the data centres: they stopped advertising their routes via BGP. That made Facebook's DNS unreachable from the rest of the internet. Recovery was slow partly because the outage also cut off the internal tools and remote access engineers would normally use, so people had to work on site, carefully bringing load back to avoid power and cache surges.

## Key lessons

- Safety checks on dangerous commands are themselves code that can have bugs.
- A sensible local safety behaviour (withdraw routes when unhealthy) can become a global failure when every node does it at once.
- Out-of-band access matters: plan for the day your normal tooling is on the broken network.
- Bring traffic back gradually after a total outage.

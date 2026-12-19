---
title: "2023-03-08 incident: infrastructure connectivity issue affecting multiple regions"
seoTitle: Datadog multi-region outage
url: https://www.datadoghq.com/blog/2023-03-08-multiregion-infrastructure-connectivity-issue/
archiveUrl: https://web.archive.org/web/20261130174851/https://www.datadoghq.com/blog/2023-03-08-multiregion-infrastructure-connectivity-issue/
company: Datadog
publishedAt: 2023-05-16
addedAt: 2026-12-07
kind: postmortem
domains: [ops-sre, cloud, infra]
tags: [kubernetes, systemd, os-updates, cilium, recovery]
difficulty: deep-dive
tldr: An automatic OS security update knocked tens of thousands of Datadog's nodes offline across five regions at once, and recovering took about two days.
incident:
  date: 2023-03-08
  duration: about 48 hours until historical data was fully backfilled
  severity: critical
  rootCause: A systemd security update, applied automatically through a legacy update channel, deleted the network routes managed by the Cilium container networking plugin when systemd-networkd restarted.
  impact: Tens of thousands of nodes in five regions went offline, making the platform, its APIs and alerting unavailable and disrupting data ingestion.
---

Datadog runs separate regions precisely so that one failure can't take down everything. On 8 March 2023 everything went down anyway. Between 06:00 and 07:00 UTC, tens of thousands of nodes across five regions and several cloud providers lost networking at the same time.

The trigger was a security update to systemd. On Ubuntu 22.04, restarting systemd-networkd removed the network routes that Cilium (the container networking layer) had set up, cutting nodes off. Datadog had turned off automatic updates in its own setup, but a legacy update channel in the base OS image still ran them, in the same default maintenance window everywhere, which is why regions that share nothing failed together.

Most of the post is about recovery, and that's the part worth reading. Restoring compute capacity hit cloud provider rate limits. Control planes had to come back before services could. Quorum-based systems were the hardest to restart, while share-nothing designs recovered more gracefully. The team prioritised live data over historical backfill, restored web access within about three hours, and declared all services operational the next day. The status page didn't say enough about what was and wasn't working, and the post says so directly.

## Key lessons

- Independent regions can still share a hidden dependency: here, the same OS image and update schedule.
- Practise running degraded at the scale of a real disaster, not just single-node failures.
- Share-nothing designs degrade and recover more gracefully than quorum-based ones.
- During a long recovery, customers need specific, product-by-product status, not just "investigating".

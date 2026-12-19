---
title: Google Cloud Networking Incident 19009
seoTitle: Google Cloud network outage
url: https://status.cloud.google.com/incident/cloud-networking/19009
archiveUrl: https://web.archive.org/web/20261103103714/https://status.cloud.google.com/incident/cloud-networking/19009
company: Google
publishedAt: 2019-06-06
addedAt: 2026-12-08
kind: postmortem
domains: [cloud, networking, infra]
tags: [maintenance-automation, control-plane, congestion, fail-static, bgp]
difficulty: deep-dive
tldr: A maintenance tool descheduled network control jobs in several US locations at once, halving network capacity and congesting Google Cloud, YouTube and Gmail for hours.
incident:
  date: 2019-06-02
  duration: about 4 hours 25 minutes
  severity: critical
  rootCause: A bug in maintenance automation let it deschedule network control-plane jobs across multiple locations at once, and without them the network eventually withdrew routes and lost over half its capacity in the affected regions.
  impact: Heavy packet loss in several US regions, Cloud Spanner unavailable in three regions, Cloud Storage errors up to 96% in one region, and slowdowns for YouTube and Gmail users.
---

Three things lined up. Google's network control-plane jobs in some regions were configured to stop during maintenance, they were eligible for a rare kind of maintenance event, and the automation that ran those events had a bug allowing it to act on several physical locations at once. When maintenance began in one place, the control plane was descheduled in others too.

The network is built to keep running for a while without its control plane, and it did, for a few minutes. Then routes were withdrawn and the remaining capacity was swamped. Engineers were alerted within minutes, but their own tools were slowed by the same congestion. Worse, the control plane's configuration had been lost when all its instances stopped, so it had to be rebuilt before capacity could come back.

## Key lessons

- Automation that can act on many locations at once needs hard limits enforced by the systems it acts on.
- Persist the configuration your control plane needs, so a restart isn't a rebuild.
- Fail-static designs buy time; know how much and make sure recovery fits inside it.
- Incident response tooling should not share the network path that is failing.

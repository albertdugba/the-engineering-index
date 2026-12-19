---
title: 'Post Incident Review: Network connectivity, issues accessing resources in West US'
seoTitle: Azure West US optical network outage
url: https://azure.status.microsoft/en-us/status/history/?trackingId=ZJV6-SGG
archiveUrl: https://web.archive.org/web/20261121040713/https://azure.status.microsoft/en-us/status/history/?trackingid=ZJV6-SGG
company: Microsoft
publishedAt: 2026-07-24
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, networking, ops-sre]
tags: [azure, automation, blast-radius, rollback, change-management]
difficulty: intermediate
tldr: 'An auto-approved repair to one optical device was over-scoped by a bug and withdrew routes from every optical device leaving an Azure West US datacenter, cutting the region off for about five hours.'
incident:
  date: 2026-07-23
  duration: about 5 hours
  severity: critical
  rootCause: 'A defect in blast-radius analysis expanded an automated optical "break-fix" from one device to every optical device leaving a datacenter. The safety check validated each device on its own, not the total, so it approved the work.'
  impact: 'Traffic into and out of West US failed or slowed for about 20 services, including App Service, AKS, Cosmos DB and ExpressRoute. Traffic inside the region was unaffected.'
---
Azure automatically repairs faulty optical network devices with "break-fix" requests that can be approved without a person. On 23 July one such repair was meant for a single device, but a bug in the blast-radius analysis widened it to every optical device carrying traffic out of one West US datacenter. The safety check looked at each device on its own and found each change acceptable; nobody checked the total. At 14:44 UTC routes were withdrawn from all those devices at once, and traffic into and out of the region started failing.

Alerts fired a minute later, but the cause was hard to see. Links and adjacencies looked healthy, the routing anomaly was triaged as a wide-area network problem, and the repair's preparation steps had failed, so nothing tied the outage to the change. Worse, the automatic rollback needed the very connectivity the repair had removed, so its retries kept failing. Engineers began a manual rollback at 17:45, finished it at 18:26, and confirmed recovery at 19:41, about five hours in.

Microsoft has fixed the defect, now blocks repairs on both diverse paths at once, and added safety checks. Planned: recording break-fix work in the change ledger, faster detection of traffic anomalies, guardrails against isolating several devices together, faster escalation from automated recovery, and a rollback that doesn't depend on what it's repairing.

## Key lessons

- Safety checks must look at the whole change, not each piece of it: many safe steps can add up to an unsafe one.
- Every automated change belongs in the change log, so responders can see what just happened.
- A rollback that relies on the thing you broke won't work. Make sure there's an out-of-band way back.
- Auto-approval is fine for small changes only if something reliably proves the change is small.

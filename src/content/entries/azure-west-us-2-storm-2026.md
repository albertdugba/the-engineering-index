---
title: 'Post Incident Review: Multiple services, power and cooling issues in West US 2'
seoTitle: Azure West US 2 power and cooling outage
url: https://azure.status.microsoft/en-us/status/history/?trackingId=GHRP-84G
archiveUrl: https://web.archive.org/web/20261121040705/https://azure.status.microsoft/en-us/status/history/?trackingid=GHRP-84G
company: Microsoft
publishedAt: 2026-05-30
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, infra, ops-sre]
tags: [azure, datacenter, power, cooling, storage, recovery]
difficulty: intermediate
tldr: 'A thunderstorm caused power sags that locked out cooling in Azure West US 2 datacenters. Servers overheated and shut down, and recovering storage and telemetry took most of a day.'
incident:
  date: 2026-05-29
  duration: about 22 hours
  severity: critical
  rootCause: 'Voltage sags and swells from a thunderstorm made cooling units in several datacenters lock out to protect themselves. Temperatures rose until infrastructure shut down.'
  impact: 'About 24 services in two West US 2 availability zones, including Storage, Virtual Machines, AKS, Cosmos DB and SQL Database, saw connectivity and availability failures. Log Analytics and Application Insights took longest to recover.'
---
At 04:24 UTC on 29 May a thunderstorm caused voltage sags and swells on the utility power feeding several Azure datacenters in West US 2. The cooling units did what they're designed to do with bad power: they locked themselves out. With no cooling, temperatures climbed until servers and network gear shut down in two availability zones.

The datacenters weren't all built the same, so some switched to generators and some didn't, and cooling had to be restarted by hand. It was back by about 05:55. Half the VMs were running again by 06:15 and 95% by noon, but the long tail took far longer. Engineers had to work out which devices were stuck in protective states, storage scale units had to be checked one after another before they could serve data (storage was confirmed as the bottleneck at 18:46), and the telemetry services had a huge backlog. Everything except Log Analytics and Application Insights was back by 20:18, and their backlog cleared at 02:30 the next morning, about 22 hours after it began.

Microsoft's planned repairs are cooling recovery runbooks, faster storage recovery, tooling to find devices stuck in protective states, more resilient Log Analytics start-up and design, and a review of the cooling units' fail-state logic.

## Key lessons

- Protective lockouts can turn a short power blip into a long outage. Know what each safety mechanism does when it trips, and how to undo it.
- Mixed facility designs mean mixed failure modes. Recovery runbooks need to cover each one.
- The first 95% of recovery is often quick; plan for the long tail of stuck devices, sequential checks and backlogs.
- Monitoring and telemetry need to recover early, because everyone else's recovery depends on them.

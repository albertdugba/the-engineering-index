---
title: 'Post Incident Review: Network Connectivity, gateway service degradation in multiple regions'
seoTitle: Azure network gateway outage
url: https://azure.status.microsoft/en-us/status/history/?trackingId=7Q30-010
archiveUrl: https://web.archive.org/web/20261121040727/https://azure.status.microsoft/en-us/status/history/?trackingid=7Q30-010
company: Microsoft
publishedAt: 2026-10-02
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, networking, ops-sre]
tags: [azure, control-plane, updates, throttling, health-checks, expressroute]
difficulty: intermediate
tldr: 'A paused batch of gateway OS updates resumed all at once, flooding a regional control plane that an earlier change had already slowed. Network gateways across about 33 Azure regions degraded for nearly six hours.'
incident:
  date: 2026-09-30
  duration: about 5 hours 45 minutes
  severity: major
  rootCause: 'Ending a pause on gateway OS and security updates released a large backlog at once, causing a surge of restarts and configuration requests. A performance change deployed earlier had already slowed configuration work on the shared regional control plane.'
  impact: 'Management operations failed intermittently for ExpressRoute, VPN, Application Gateway, Firewall, Bastion and Virtual WAN in about 33 regions. Some ExpressRoute gateways lost on-premises connectivity for about 30 minutes.'
---
Azure had paused OS and security updates to its network gateways. When the pause ended on 30 September, a large backlog of updates resumed at once, and gateways across about 33 regions started restarting and asking the regional control plane for their configuration. That control plane was already slower than normal because of a performance change deployed earlier, and its throttling and load protection didn't hold. From 20:30 UTC, management operations for ExpressRoute, VPN Gateway, Application Gateway, Azure Firewall, Bastion and Virtual WAN failed intermittently.

The worst hit were some ExpressRoute gateways. Each was marked healthy after its update before its configuration had actually been restored, so the update moved on to its redundant partner too early, and both halves of the pair lost connectivity to customers' on-premises networks. They came back after about 30 minutes of failed retries, by falling back to their last known-good configuration.

Updates were paused at 21:45. Shifting traffic only helped for a while, and the earlier performance change wasn't identified as the cause until 23:55. Rolling it back finished at 02:15 on 1 October. Microsoft plans to resume paused updates in stages, fix ExpressRoute health checks so "healthy" means configured, scale the control plane, and add throttling and load shedding.

## Key lessons

- Lifting a pause is a deployment of everything that queued up during it. Release the backlog gradually.
- A health check that passes before the instance is really ready will let a rollout take out both halves of a redundant pair.
- Shared control planes need load shedding that works under surges, not only under normal load.
- Last-known-good fallbacks are worth having: here they ended the worst of the impact.

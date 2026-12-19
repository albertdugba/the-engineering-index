---
title: "Post Incident Review: Azure Front Door connectivity issues across multiple regions"
seoTitle: Azure Front Door outage
url: https://azure.status.microsoft/en-us/status/history/?trackingId=YKYN-BWZ
archiveUrl: https://web.archive.org/web/20261119024556/https://azure.status.microsoft/en-us/status/history/?trackingId=YKYN-BWZ
company: Microsoft
publishedAt: 2025-10-29
addedAt: 2026-12-07
kind: postmortem
domains: [cloud, networking, ops-sre]
tags: [cdn, config-deploys, latent-bug, rollback, azure]
difficulty: intermediate
tldr: A valid customer configuration change hit a dormant bug in Azure Front Door, crashed edge servers worldwide, and took down Microsoft 365, the Azure Portal and thousands of sites for over eight hours.
incident:
  date: 2025-10-29
  duration: about 8 hours 24 minutes
  severity: critical
  rootCause: A customer configuration change, processed across two incompatible control-plane versions, produced metadata that triggered a latent crash bug in Azure Front Door's edge servers; the crash happened asynchronously, so safety checks passed it before it failed.
  impact: Connection timeouts and DNS failures for Azure Front Door and CDN customers worldwide, including the Azure Portal, Microsoft 365, Entra ID components and many Azure services.
---

Azure Front Door is Microsoft's global edge network, sitting in front of many customer sites and Microsoft's own services. On 29 October 2025 it started failing everywhere at once, taking out the Azure Portal, parts of Microsoft 365 and Entra ID, and a long list of customer apps.

The trigger was an ordinary, valid customer configuration change. It happened to be processed by two different versions of the control plane, which together produced metadata that a dormant bug in the edge software couldn't handle. Azure has a protection system that rolls changes out in stages and stops them if servers become unhealthy. But this crash happened a few minutes after the change was applied, not immediately, so the change passed each stage and reached most edge sites before anything failed. Worse, the "last known good" snapshot already contained the bad metadata, so a simple rollback wasn't possible. Engineers had to fix the snapshot by hand and recover edge sites gradually to avoid overloading them.

The PIR is open about the follow-up: configuration is now fully processed before it reaches production stages, processing is moving out of the servers that handle traffic, rollouts are being sped up, and the edge network is being split into small isolated cells so one customer's change can't take down everyone.

## Key lessons

- Staged rollouts only protect you if failures show up within each stage; delayed crashes slip through.
- Check that your "last known good" is actually good before you need it.
- Keep processing of customer input away from the processes that serve traffic.
- Have fallbacks that don't depend on the thing that failed (the Portal's own failover was incomplete).

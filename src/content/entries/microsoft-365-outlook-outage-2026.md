---
title: 'Microsoft 365 outage: a July gateway fix takes Outlook down for a day'
seoTitle: Microsoft 365 Outlook outage
url: https://www.theregister.com/saas/2026/11/16/microsoft-blames-monster-email-outage-on-software-defect-introduced-in-july-fix/5310026
archiveUrl: https://web.archive.org/web/20261201021454/https://www.theregister.com/saas/2026/11/16/microsoft-blames-monster-email-outage-on-software-defect-introduced-in-july-fix/5310026
company: Microsoft
publishedAt: 2026-11-16
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, networking, ops-sre]
tags: [latent-bug, cascading-failure, load-testing, capacity, failover, email, outlook]
difficulty: intermediate
tldr: A months-old bug in Microsoft 365's network gateways surfaced under heavy load, and failover spread it until most servers stopped responding. Outlook and Exchange Online were down for about a day.
incident:
  date: 2026-11-12
  duration: about 24 hours
  severity: critical
  rootCause: A fix deployed to Microsoft 365's network gateway servers in July 2026 carried a latent lock-contention bug that exhausted CPU and memory, worst on newer machines with more cores. Load tests had used older, smaller hardware, so it went unnoticed for months.
  impact: Most users couldn't reach Exchange Online mailboxes from Outlook or other mail apps, and mail was delayed; some messages to inactive consumer mailboxes were never delivered. Teams, OneDrive and SharePoint were disrupted but recovered sooner.
---

Microsoft doesn't publish its Microsoft 365 post-incident reports on a public page: they sit in the Microsoft 365 admin center. This entry links to The Register's coverage of the preliminary report. Its [follow-up on the final report](https://www.theregister.com/saas/2026/11/23/microsoft-mega-outage-report-reveals-testing-gaps-and-emails-that-never-arrived/5311656) adds what happened to delayed mail and what Microsoft is changing.

Every connection to Microsoft 365 passes through a fleet of network gateway servers. In July 2026 Microsoft rolled out a fix to those servers that, without anyone noticing, introduced lock contention inside an internal process. Under enough load it used up the machine's CPU and memory, and it was worse on newer servers with more cores. Microsoft's load tests ran on older hardware with fewer cores, so the fix passed and then ran worldwide for more than three months without trouble.

On 12 November three things lined up. About 15 hours earlier, Teams had failed over onto the same gateways that serve Exchange Online, which added load and changed the traffic pattern. Nearly 14% of gateway capacity was already out of service after an unrelated problem the day before. Then load climbed as North America came online. Gateways began to stop responding, and their traffic was sent to other gateways, which had the same bug and now carried even more load. Within two hours the bug had surfaced across the fleet, and at the worst point more than 80% of the servers were unresponsive.

Teams, OneDrive and SharePoint could move to other infrastructure and recovered early. Exchange Online is too big to move that way, so Outlook stayed down. Restarting servers didn't help: queued traffic knocked them over again, and the automated recovery wasn't built for most of the fleet failing at once. A normal rollback wasn't an option either, because the bad change was months old and had other changes on top of it. Engineers paused all deployments, added capacity and rerouted traffic. They then patched the servers back to the earlier, known-good code path, a group at a time, and service was healthy again by about 16:10 UTC on 13 November.

The final report says queued business mail was all delivered in the end, after Microsoft extended the retry window to 48 hours. Some messages to consumer mailboxes inactive for over 30 days still expired and bounced. Microsoft's follow-ups:
- partition the gateways so a failure stays contained instead of spreading worldwide
- keep more spare capacity
- load-test new hardware with realistic peak traffic
- test failover more widely
- improve diagnostics and change auditing for Windows changes

## Key lessons

- Load-test on the hardware you run in production: here the bug only appeared on newer machines with more cores.
- Failover sends load to servers that may have the same bug. Plan for that, or failover becomes the way the failure spreads.
- A change that's been live for months can't be rolled back quickly. Know how you'd revert or patch old code in a hurry.
- Count spare capacity after the things that are already broken, and after other services fail over onto shared infrastructure.
- Automated recovery that works for a few failed servers can make things worse when most of the fleet is down.

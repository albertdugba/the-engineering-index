---
title: October 21 post-incident analysis
seoTitle: "GitHub outage: MySQL failover split brain"
url: https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/
archiveUrl: https://web.archive.org/web/20261117003053/https://github.blog/news-insights/company-news/oct21-post-incident-analysis/
lastChecked: 2026-12-07
company: GitHub
publishedAt: 2018-10-30
addedAt: 2026-12-07
kind: postmortem
domains: [databases, networking, ops-sre]
tags: [mysql, failover, network-partition, orchestrator, consistency]
difficulty: deep-dive
tldr: A 43-second network blip caused an automated MySQL failover across the country, and untangling the split writes took 24 hours.
incident:
  date: 2018-10-21
  duration: 24 hours 11 minutes
  severity: critical
  rootCause: Brief network partition triggered automated cross-region database failover, leaving writes split between two coasts.
  impact: Degraded GitHub.com for a full day, with delayed webhooks, Pages builds and inconsistent data shown to users.
---

During routine work replacing failing optical equipment, GitHub's US East Coast hub lost connectivity to its main East Coast data center for 43 seconds. In that window, Orchestrator, the tool managing MySQL topology, promoted West Coast databases to primaries. When the network came back, some writes existed only on the East Coast and others only on the West.

Failing back wasn't simple: the West Coast was not set up to serve GitHub's traffic with acceptable latency, and the team chose to prioritise data integrity over a fast recovery. They restored from backups, replayed and reconciled writes, and worked through a backlog of queued jobs, keeping users informed throughout.

## Key lessons

- Automated failover needs guardrails about *where* it can fail over to, not just *whether* it should.
- Decide in advance which you'll favour, availability or data integrity, so you aren't deciding at 2am.
- Short network events can cause long incidents when they trigger state changes that are hard to reverse.
- Restoring large databases from backup takes hours; know that number before you need it.

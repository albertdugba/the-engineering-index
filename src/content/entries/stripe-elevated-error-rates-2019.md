---
title: "Root cause analysis: significantly elevated error rates on 2019-07-10"
seoTitle: Stripe API outage
url: https://stripe.com/rcas/2019-07-10
archiveUrl: https://web.archive.org/web/20260515104051/https://stripe.com/rcas/2019-07-10
company: Stripe
publishedAt: 2019-07-12
addedAt: 2026-12-08
kind: postmortem
domains: [fintech, databases, ops-sre]
tags: [database, failover, leader-election, rollback, incident-response]
difficulty: intermediate
tldr: A latent bug in a database's leader election left a shard unable to accept writes, and the rollback meant to prevent a repeat caused a second, longer outage.
incident:
  date: 2019-07-10
  duration: two windows of 27 and 93 minutes
  severity: critical
  rootCause: A fault in a database upgrade's election logic only appeared when several nodes had stalled, so the shard could not elect a primary; rolling the election code back then clashed with a recent config setting and starved every shard of CPU.
  impact: Most Stripe API requests failed during both windows.
---

Stripe's first outage began when the primary of a database cluster failed. Two other nodes in that cluster had quietly stalled days earlier while still reporting healthy, and a bug introduced by a minor upgrade months before meant the cluster could not elect a new primary in that situation. The shard stopped accepting writes, and because API servers shared work with it, the whole API suffered. Restarting the cluster to force an election fixed it within half an hour.

To stop it happening again, the team rolled back the election protocol to the earlier version. That old version interacted badly with a configuration setting introduced more recently, and a few hours later all affected shards ran out of CPU. Responders at first assumed it was the original problem and reused the same playbook, which cost time. Getting the corrective config out was slow because the machines were already starved of CPU.

## Key lessons

- Nodes that stop reporting metrics should alert, not look healthy.
- Changes made during or right after an incident are risky; treat a rollback as a deploy that needs review.
- Don't assume a second failure has the same cause as the first; check before reusing a playbook.
- Isolate shards so one stuck shard can't take compute away from everything else, and limit client retries.

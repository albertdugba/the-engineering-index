---
title: Summary of the Amazon DynamoDB service disruption in the Northern Virginia (US-EAST-1) Region
seoTitle: AWS DynamoDB DNS outage in us-east-1
url: https://aws.amazon.com/message/101925/
archiveUrl: https://web.archive.org/web/20261202163738/https://aws.amazon.com/message/101925/
company: AWS
publishedAt: 2025-10-23
addedAt: 2026-12-07
kind: postmortem
domains: [cloud, ops-sre, networking, databases]
tags: [dns, race-condition, dynamodb, ec2, automation, cascading-failure]
difficulty: deep-dive
tldr: A race between two copies of DynamoDB's DNS automation left its main endpoint with no IP addresses, and the knock-on effects kept parts of AWS's biggest region broken for 14 hours.
incident:
  date: 2025-10-19
  duration: about 14.5 hours (DynamoDB itself about 3 hours)
  severity: critical
  rootCause: A delayed DNS Enactor applied an old DNS plan over a newer one, and a clean-up job then deleted that plan, leaving DynamoDB's regional endpoint with an empty DNS record.
  impact: DynamoDB in us-east-1 was unreachable for nearly three hours, and EC2 launches, load balancers and many services that depend on them stayed impaired until the afternoon, taking down a large share of the internet's apps.
---

Late on 19 October 2025, DynamoDB's address in us-east-1 stopped resolving. Clients, and AWS's own services, simply couldn't find it. Because so much of AWS depends on DynamoDB, and so much of the internet depends on us-east-1, the effects spread fast.

DynamoDB's DNS is managed by automation in two parts: a Planner that writes versioned DNS plans and three independent Enactors that apply them. One Enactor got badly delayed. Meanwhile another applied a newer plan and then ran a clean-up that deletes plans much older than the current one. The delayed Enactor's check that its plan wasn't stale had been done long before, so it overwrote the new plan with its old one, which the clean-up then deleted. The endpoint was left with no addresses, in a state the automation couldn't repair on its own. Engineers found it in about 50 minutes and fixed DNS by hand.

The longer story is recovery. DynamoDB was back within three hours, but the system that manages leases on EC2's physical servers had fallen so far behind that it collapsed under its own catch-up work and had to be throttled and restarted. Then network configuration for new instances backed up, then load balancer health checks started flapping and moving traffic between zones. EC2 only fully recovered in the afternoon. AWS disabled the DNS automation worldwide until it's fixed, and added rate limits and tests across the systems involved.

## Key lessons

- Redundant copies of automation can race each other; a staleness check must hold at the moment of writing, not just at the start.
- Recovery creates its own load: backlogs can collapse a system that was otherwise healthy.
- Automatic failover needs limits, or flapping health checks make things worse.
- The deeper a dependency (DNS for a core database), the wider and slower the blast radius.

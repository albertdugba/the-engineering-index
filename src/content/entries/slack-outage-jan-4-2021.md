---
title: Slack's outage on January 4th 2021
seoTitle: Slack outage after the holidays
url: https://slack.engineering/slacks-outage-on-january-4th-2021/
archiveUrl: https://web.archive.org/web/20261115111657/https://slack.engineering/slacks-outage-on-january-4th-2021/
lastChecked: 2026-12-07
company: Slack
publishedAt: 2021-02-01
addedAt: 2026-12-07
kind: postmortem
domains: [cloud, networking, ops-sre]
tags: [aws, transit-gateway, autoscaling, cold-cache, traffic-spike]
difficulty: intermediate
tldr: On the first workday after the holidays, a saturated AWS Transit Gateway and well-meaning autoscaling turned a traffic spike into a full outage.
incident:
  date: 2021-01-04
  severity: critical
  rootCause: An AWS Transit Gateway couldn't scale fast enough for the post-holiday traffic surge; autoscaling reacted to the resulting symptoms in ways that made it worse.
  impact: Slack was unavailable or badly degraded for many users on a busy morning.
---

Slack's traffic drops over the holidays. On the first Monday back, client caches were cold and everyone reconnected at once. One of the AWS Transit Gateways linking Slack's VPCs became overloaded, causing packet loss between the web tier and its backends.

Then the automation joined in. Slow backends looked like idle web servers, so autoscaling scaled the web tier *down*, even ending responders' SSH sessions as instances disappeared, and then tried to scale up quickly into a provisioning system that couldn't keep up. AWS's own monitoring spotted the packet drops and its engineers raised the gateway's capacity by hand. Slack's follow-ups focus on load-testing its provisioning service and rethinking the health checks and autoscaling rules that piled on.

## Key lessons

- Know your seasonal traffic patterns: "the first day back" can look nothing like a normal day.
- Autoscaling acts on symptoms; check what it does when the real problem is elsewhere.
- "Managed" infrastructure still has limits. Monitor the managed pieces too.
- Incident tooling must keep working while the fleet is shrinking under you.

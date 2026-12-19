---
title: 'Incident with GitHub.com (17 August 2026 root cause analysis)'
seoTitle: "GitHub.com outage: Istio sidecar limit"
url: https://www.githubstatus.com/incidents/zkxwbgr0cnmx
archiveUrl: https://web.archive.org/web/20261121040718/https://www.githubstatus.com/incidents/zkxwbgr0cnmx
company: GitHub
publishedAt: 2026-08-17
addedAt: 2026-12-09
kind: postmortem
domains: [ops-sre, infra, networking]
tags: [capacity, autoscaling, load-balancing, istio, retries, retry-storm]
difficulty: intermediate
tldr: 'Record traffic saturated GitHub''s Central US load balancers when a sidecar didn''t scale. Retry storms, including a latent VS Code bug that multiplied Copilot traffic 10x, stretched it to nearly eight hours.'
incident:
  date: 2026-08-17
  duration: 7 hours 47 minutes
  severity: critical
  rootCause: 'At a new traffic peak, an Istio sidecar hit its concurrency limit and didn''t scale, because autoscaling watched the host service but not the sidecar. HAProxy nodes then ran out of flow capacity, degrading the authentication path, and optimistic retries overloaded the internal load balancers.'
  impact: 'Web and API error rates reached about 20%, and archive and raw downloads about 50%. Sign-in (SAML/OIDC), SCIM, Actions and Copilot were affected; Copilot token traffic jumped from 7–9K to 70–100K requests per second.'
---
On 17 August GitHub hit a new traffic peak. In its Central US datacenter, an Istio sidecar on a critical path reached its concurrency limit and didn't scale, because the autoscaling policy watched the main service and not the sidecar's limits. Four HAProxy load-balancer nodes then ran out of flow capacity, which degraded the authentication path that much of GitHub depends on. From 13:28 UTC, web and API requests failed at up to about 20%, archive and raw downloads at about 50%, and SAML/OIDC sign-in, SCIM, Team Sync, Actions and Copilot all suffered.

Retries made it worse at each step. Optimistic retries overloaded the internal load balancers. Moving traffic to Northern Virginia triggered a retry storm there. And slow replies from one internal endpoint set off a latent retry bug in VS Code that multiplied Copilot token traffic about tenfold, from 7–9K to 70–100K requests per second. Scraping on download endpoints added to the load. Pausing HAProxy on the saturated nodes brought a fast, broad recovery, and most services were back by 16:36. Copilot took until 21:02: GitHub had to block token requests at the load balancer and ramp them back site by site.

The RCA lists fixing autoscaling to account for sidecar concurrency, auditing Istio limits, reviewing retry limits and backoff in gateways and clients, fixing the VS Code behaviour, and better load-balancer capacity monitoring and failover safeguards. In a [follow-up post](https://blog.github.com/news-insights/company-news/the-august-17-outage-and-the-work-ahead/), GitHub's CTO says this was a capacity failure, not a bad deploy, as monthly commits doubled from 1.4 to 2.9 billion since April. GitHub has since added over 3 million CPU cores and moved more load to Azure.

## Key lessons

- Autoscale on every limit in the request path, including sidecars and proxies, not only the main service.
- Client retries need budgets and backoff, and that includes your own desktop and IDE clients.
- Failing traffic over to another region can carry the retry storm with it.
- Blocking a misbehaving client and ramping it back gradually can be the fastest way to recover.

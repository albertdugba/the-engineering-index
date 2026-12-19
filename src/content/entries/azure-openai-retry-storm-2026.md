---
title: 'Post Incident Review: Azure OpenAI Service, latency and intermittent failures in multiple regions'
seoTitle: Azure OpenAI retry storm
url: https://azure.status.microsoft/en-us/status/history/?trackingId=LYXT-C1Z
archiveUrl: https://web.archive.org/web/20261113183455/https://azure.status.microsoft/en-us/status/history/?trackingId=LYXT-C1Z
company: Microsoft
publishedAt: 2026-05-30
addedAt: 2026-12-09
kind: postmortem
domains: [ai, cloud, ops-sre]
tags: [azure, openai, retries, retry-storm, rate-limiting, load-balancing]
difficulty: intermediate
tldr: 'An internal change made capacity errors retriable, and a large Microsoft workload retried them instantly, up to 48 times each. The retry storm overloaded Azure OpenAI''s shared load balancer for about seven hours.'
incident:
  date: 2026-05-29
  duration: about 7.5 hours
  severity: major
  rootCause: 'An upstream API change made capacity failures look retriable. A first-party Microsoft workload retried them immediately, with no backoff or jitter and up to 48 extra attempts per request, overloading the shared inference load balancer.'
  impact: 'Higher latency, timeouts and 5xx errors for Azure OpenAI inference in several regions, worst in Europe and Australia East.'
---
Azure OpenAI's inference service is shared by customers and by Microsoft's own products. On 29 May a change in an API layer used by a large internal workload (Microsoft 365 and Copilot-related) altered how capacity errors were returned, so callers now saw them as retriable. That workload retried at once, with no backoff and no jitter, up to 48 extra times per request. Internal traffic also skipped the rate limits that apply to customers and reached the routing layer more directly, so the retry storm landed straight on the shared inference load balancer.

Success rates started falling at 09:39 UTC, first in Australia East. Some regions couldn't scale out because they had hit their VM quota, and overloaded processes ran out of memory. At 12:17 engineers disabled an error-handling component they suspected, and things improved, but that only treated a symptom: the problem came back in Sweden Central at 14:40. At 16:30 they moved the internal workload onto its own infrastructure and rolled back the upstream change, and impact ended at 17:05.

Microsoft plans to give large first-party AI workloads dedicated routing, work with upstream teams on retry policy and telemetry, add overload protection and throttling, and improve runbooks and alerts.

## Key lessons

- Retries need backoff, jitter and a budget. Without them, a client turns a capacity problem into an outage.
- Changing which errors are retriable is a behaviour change for every caller.
- Internal traffic should face the same rate limits as external traffic, especially on shared infrastructure.
- If a fix helps but you can't explain why, keep looking: it may only be treating a symptom.

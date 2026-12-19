---
title: Google Cloud, Google Workspace and Google Security Operations incident report (June 12, 2025)
seoTitle: Google Cloud Service Control outage
url: https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW
archiveUrl: https://web.archive.org/web/20261130022101/https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW
company: Google
publishedAt: 2025-06-13
addedAt: 2026-12-07
kind: postmortem
domains: [cloud, ops-sre]
tags: [null-pointer, feature-flags, global-replication, backoff, spanner]
difficulty: intermediate
tldr: A new code path without a feature flag or error handling met a policy record with blank fields, which replicated worldwide in seconds and crash-looped Google Cloud's API gatekeeper in every region.
incident:
  date: 2025-06-12
  duration: about 3 hours for most regions, with some products affected for 7 hours
  severity: critical
  rootCause: A new quota-check path in Service Control, shipped without a feature flag or error handling, crashed on a null value when a policy with blank fields was replicated to every region within seconds.
  impact: API requests across dozens of Google Cloud, Workspace and Security Operations products returned 503 errors worldwide, and many third-party apps built on them failed.
---

Service Control is the part of Google Cloud that checks whether an API request is allowed and within quota. Every region runs it, so when it breaks, almost everything breaks.

On 29 May 2025 Google added a new quota-policy check. The code was rolled out region by region, the usual safe practice, but the new path was only triggered by a certain kind of policy, so the rollout never actually exercised it. It had no feature flag and no handling for missing data. On 12 June a policy with blank fields was written to the database. Policy data replicates globally within seconds, so every region received it at once, hit a null pointer and went into a crash loop.

Google found the cause within ten minutes and had a "red button" to turn off the path within about 40. Smaller regions recovered quickly, but in large ones such as us-central1 thousands of tasks restarted together and overwhelmed the database underneath, because Service Control had no randomised backoff. That took hours more. Google's status page was also affected, so the first public update came an hour in. Fixes include feature flags for all critical changes, failing open for non-critical checks, slower global propagation of policy data, and backoff everywhere.

## Key lessons

- Staged rollouts of code don't help if data reaches every region at once.
- Put new code paths behind a feature flag, off by default.
- Non-essential checks should fail open rather than block every request.
- Restarting everything at once needs randomised backoff, or recovery causes its own outage.

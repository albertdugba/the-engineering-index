---
title: Roblox return to service 10/28–10/31 2021
seoTitle: Roblox 73-hour outage
url: https://about.roblox.com/newsroom/2022/01/roblox-return-to-service-10-28-10-31-2021
archiveUrl: https://web.archive.org/web/20261207200103/https://about.roblox.com/newsroom/2022/01/roblox-return-to-service-10-28-10-31-2021
lastChecked: 2026-12-07
company: Roblox
publishedAt: 2022-01-20
addedAt: 2026-12-07
kind: postmortem
domains: [infra, ops-sre, data, observability]
tags: [consul, boltdb, service-discovery, shared-infrastructure, observability]
difficulty: deep-dive
tldr: Two unrelated problems deep inside Consul, the backbone of Roblox's infrastructure, took the platform down for 73 hours.
incident:
  date: 2021-10-28
  duration: 73 hours
  severity: critical
  rootCause: A newly enabled Consul streaming feature caused heavy contention under high load, and a pathological BoltDB performance issue compounded it.
  impact: Roblox was unavailable to its tens of millions of daily players for three days.
---

Roblox relied on a single, heavily loaded HashiCorp Consul cluster for service discovery, health checks and key-value storage across many workloads. Enabling a relatively new streaming feature under unusually high read and write load led to severe contention. Separately, Roblox's load pattern triggered a pathological performance problem in BoltDB, which Consul uses for its write-ahead log.

Each issue looked like the other, and the monitoring that would have helped also depended on Consul. Written with HashiCorp, the post follows the investigation day by day, including false leads such as hardware and load, through to the fixes. It's one of the most detailed public accounts of debugging a distributed-systems dependency under pressure.

## Key lessons

- A single shared cluster that everything depends on turns any problem in it into a total outage.
- Observability must not depend on the system you're trying to observe.
- New features in critical infrastructure deserve extra caution under unusual load.
- Two simultaneous, unrelated root causes are far harder to find than one; resist settling on the first explanation.

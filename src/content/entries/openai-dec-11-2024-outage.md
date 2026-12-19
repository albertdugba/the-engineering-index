---
title: API, ChatGPT & Sora facing issues (December 11, 2024 incident write-up)
seoTitle: ChatGPT and OpenAI API outage
url: https://status.openai.com/incidents/ctrsv3lwd797
archiveUrl: https://web.archive.org/web/20261202102358/https://status.openai.com/incidents/ctrsv3lwd797
lastChecked: 2026-12-07
company: OpenAI
publishedAt: 2024-12-12
addedAt: 2026-12-07
kind: postmortem
domains: [ai, infra, ops-sre, observability]
tags: [kubernetes, control-plane, dns, telemetry, rollout]
difficulty: intermediate
tldr: A new telemetry service overloaded the Kubernetes control plane in OpenAI's largest clusters, breaking DNS-based service discovery across every product.
incident:
  date: 2024-12-11
  duration: about 4 hours 20 minutes
  severity: critical
  rootCause: A telemetry service config made every node run Kubernetes API operations whose cost grew with cluster size, overwhelming the API servers in large clusters.
  impact: ChatGPT, the API and Sora were degraded or fully unavailable from 3:16 PM to 7:38 PM PST.
---

OpenAI rolled out a new telemetry service to its fleet of Kubernetes clusters. Its configuration caused every node to run expensive Kubernetes API operations, and in the largest clusters thousands of nodes doing so at once overwhelmed the control plane. The change had passed testing in a staging cluster, which was too small to show the problem.

Workloads can keep running without the control plane, but DNS-based service discovery depended on it. DNS caching hid the problem for a while, until the rollout had already reached the whole fleet. Detection worked quickly, but the fix (removing the service) needed access to the very control plane that was overloaded, so engineers had to find other ways in: scaling down clusters, blocking access to the API, and scaling up API servers.

## Key lessons

- Staging that is smaller than production won't catch problems that scale with cluster size.
- Caches can delay the signal from a failure until it's everywhere; factor that into rollout speed.
- Keep a break-glass path to your control plane that still works when it's overloaded.
- Infrastructure changes, including "just telemetry", deserve the same phased rollouts as product code.

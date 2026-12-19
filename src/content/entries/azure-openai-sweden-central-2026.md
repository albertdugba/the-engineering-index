---
title: "Post Incident Review: Azure OpenAI Service and Azure AI services, intermittent failures in Sweden Central"
seoTitle: Azure OpenAI outage in Sweden Central
url: https://azure.status.microsoft/en-us/status/history/?trackingId=7QL5-Z50
archiveUrl: https://web.archive.org/web/20261207232839/https://azure.status.microsoft/en-us/status/history/?trackingId=7QL5-Z50
company: Microsoft
publishedAt: 2026-09-29
addedAt: 2026-12-07
kind: incident
domains: [ai, cloud, ops-sre]
tags: [caching, health-checks, retry-storms, azure-openai, deploys]
difficulty: intermediate
tldr: A deploy cleared caches at peak time, traffic to the backend jumped twentyfold, and health checks that depended on the database kept restarting healthy servers, breaking Azure's AI services in one region for six hours.
incident:
  date: 2026-09-29
  duration: about 6 hours
  severity: major
  rootCause: A planned deployment cleared an internal service's caches during peak traffic, two defects sent most lookups past the cache to the backend, and health checks that depended on database connectivity restarted healthy instances in a loop.
  impact: Intermittent failures, high latency and 500/503 errors for Azure OpenAI, Foundry and other Azure AI services in Sweden Central.
---

A short, very readable review of a familiar chain reaction. A routine deployment of an internal service in Sweden Central went out during peak hours and cleared its caches. Two separate bugs meant most lookups then skipped the cache entirely and went straight to the backend, so backend traffic hit about twenty times normal within minutes.

The caching layer saturated, connections stayed open longer, and servers ran out of outbound connections. Then the health checks made it worse: they tested database connectivity, so when the database was unreachable, perfectly healthy instances were marked unhealthy and restarted, cutting capacity and adding even more retries. Adding servers didn't help, and the existing network metrics didn't clearly show connection exhaustion, which is why it took most of the day to find. Changing the health check to stop depending on remote connections broke the loop, and the service recovered within twenty minutes.

## Key lessons

- Don't deploy cache-clearing changes at peak time, and warm caches before they take traffic.
- Health checks should test the instance itself; checking a shared dependency turns its outage into yours.
- Add rate limits on the backend so a cache miss storm can't overwhelm it.
- Make sure you have metrics for the resource that actually runs out (here, outbound connections).

---
title: "Scaling Batch API: reliable and half-price inference at scale"
seoTitle: OpenRouter Batch API architecture and scaling
url: https://openrouter.ai/blog/announcements/batch-api-update/
archiveUrl: https://web.archive.org/web/20261222201324/https://openrouter.ai/blog/announcements/batch-api-update/
company: OpenRouter
publishedAt: 2026-12-21
addedAt: 2026-12-22
kind: architecture
domains: [ai, infra, performance]
tags: [llm, batch-processing, caching, routing, api-design]
difficulty: intermediate
tldr: OpenRouter explains how it scaled its multi-provider Batch API to over 500M monthly requests, combining prompt caching with automated failover and health routing.
---

OpenRouter transitioned its Batch API from a beta polling interface into a scaled production system handling more than 500 million requests a month across 13 providers and 137 models. To support high-throughput asynchronous workloads such as evals, document extraction, and reasoning, the service added signed completion webhooks, cursor-based pagination for large outputs, mid-flight batch cancellations, and cleanup endpoints. The system also normalises provider errors, failing invalid payloads immediately at submit and returning isolated row errors for upstream failures instead of aborting whole jobs.

The architecture delivers cost reductions by pairing 50% batch discounts with prompt caching. Because batch runs group requests with identical prefixes, like system prompts or few-shot examples, cache hit rates remain elevated across jobs. To preserve reliability across disparate upstream vendors, OpenRouter tracks admission lag, wait times, and failure rates to dynamically route batch traffic to alternative healthy endpoints when a primary provider develops large backlogs or high error rates.

The article concludes with a guide on routing Gemini workloads via Vertex AI using customer-owned Google Cloud credentials (BYOK) and promotes OpenRouter's batch quickstart and enterprise features.

## Key lessons

- Pairing batch aggregation with prompt caching creates compounding savings by keeping shared prefixes warm across thousands of items.
- Batch architectures must isolate row-level payload failures and upstream anomalies to prevent individual invalid items from terminating entire multi-hour jobs.
- Dynamic health-based routing that accounts for queue depth and admission lag is essential when orchestrating background workloads across multiple third-party model providers.
- Providing webhooks alongside cursor-paginated endpoints eliminates the operational overhead of aggressive client-side polling loops on large batch jobs.

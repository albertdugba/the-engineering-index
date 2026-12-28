---
title: How we manage the lifecycle of ZDR prompts
seoTitle: Together AI Zero Data Retention prompt lifecycle
url: https://www.together.ai/blog/zero-data-retention
archiveUrl: https://web.archive.org/web/20261221191815/https://www.together.ai/blog/zero-data-retention
company: Together AI
publishedAt: 2026-12-21
addedAt: 2026-12-24
kind: architecture
domains: [security, ai, cloud]
tags: [zero-data-retention, inference, prompt-caching, llm-serving, privacy]
difficulty: intermediate
tldr: Together AI outlines the mechanics of its Zero Data Retention pipeline, detailing how prompts, derived representations, and tiered KV caches are handled and evicted across edge and GPU infrastructure.
---

As LLM context windows grow and agentic workflows integrate deep enterprise data, inference requests frequently contain intellectual property. Together AI implements default Zero Data Retention (ZDR) across accounts. The scope covers not only raw prompt and response strings, but also reconstructible representations such as token IDs, KV cache tensors, metadata fields like session identifiers, and derived values including routing hashes and embeddings.

Requests travel through edge gateways, regional routers in GPU data centres, inference servers, and GPU model workers before returning along the same path. Payload data is kept in memory only for the duration of the request lifecycle and discarded upon completion, failure, or cancellation. The primary exception is the hierarchical KV cache, which can store prefix data in GPU memory, host RAM, or NVMe storage. KV cache entries are subject to early eviction under memory pressure and an enforced maximum time-to-live of 24 hours, with isolation achieved via salt values on serverless infrastructure or isolation to dedicated deployments.

To prevent data leakage into telemetry, the architecture uses code checks, sanitisation filters, and automated path tests across application logs, traces, and crash dumps. ZDR explicitly excludes operational usage metadata needed for billing, batch files (retained for seven days), and test playground uploads (retained for 24 hours). Passthrough third-party models are automatically disabled whenever ZDR is active.

## Key lessons

- Treat derived artifacts such as embeddings, token IDs, and cache tensors with the same privacy controls as raw user inputs.
- Set hard, automated time-to-live ceilings on intermediate cache states across all storage tiers, from GPU VRAM to disk.
- Validate log sanitisation continuously with automated end-to-end path tests rather than relying solely on static code analysis.
- Isolate shared serverless cache lookups using tenant or workload salt keys to prevent unauthorised prefix reuse across clients.

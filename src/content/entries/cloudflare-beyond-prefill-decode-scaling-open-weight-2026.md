---
title: "Beyond prefill-decode: scaling open-weight multimodal LLMs with TEPD disaggregation"
seoTitle: Cloudflare TEPD LLM inference architecture
url: https://blog.cloudflare.com/tepd-disaggregation/
archiveUrl: https://web.archive.org/web/20261225081638/https://blog.cloudflare.com/tepd-disaggregation/
company: Cloudflare
publishedAt: 2026-12-23
addedAt: 2026-12-24
kind: architecture
domains: [ai, infra, performance]
tags: [llm-inference, vllm, kv-cache, multimodal, disaggregation, deepseek]
difficulty: deep-dive
tldr: Cloudflare disaggregated tokenization and vision encoding from prefill and decode, cutting p95 time to first token by 51.9% and skipping redundant image encodings through precise KV cache routing.
---

Standard LLM inference architectures combine tokenization, vision encoding, and prefill onto the same machines. In multimodal workloads, this causes several bottlenecks: single-worker CPU tokenizers block waiting GPUs, vision encoders consume GPU memory that would otherwise hold KV cache, and independent prefill pods frequently re-encode identical images across multi-turn chats because encoder caches are local rather than shared.

Cloudflare restructured its Workers AI pipeline into tokenize-encode-prefill-decode (TEPD) disaggregation, initially deployed on DeepSeek-V4.1-Flash-1214. CPU-based tokenizer services generate complete token sequences before routing. A custom Rust load balancer extracts image grid dimensions directly from image headers to calculate exact token counts without decoding pixels. The balancer queries KV Lookup, a low-latency index tracking 745 million cached pages, to find matching prompt prefixes across local GPU memory and Mooncake distributed storage. Requests are routed to the pod with the longest local cache match, and images already covered by the cached prefix completely skip the vision encoder. Remaining images run on a standalone pool of single-GPU encoder replicas that stream embeddings straight to prefill GPU memory over RDMA.

In production, TEPD dropped p95 time to first token by 51.9%, increased prompt token throughput by 24.2%, and skipped 92.4% of image encodings. During implementation, the team fixed an upstream vLLM leak where timed-out requests orphaned vision embeddings in prefill transfer buffers, and patched the Mooncake connector to avoid scheduler delays during distributed cache fetches.

## Key lessons

- Decoupling heterogeneous pipeline stages with vastly different compute profiles prevents resource contention between CPU tokenizers, vision encoders, and prefill GPUs.
- Extracting metadata from input headers enables structural layout calculation and exact cache lookups before committing expensive compute resources.
- Tracking global cache residency in an in-memory index provides precise cache-aware routing without relying on brittle client-side session affinity headers.
- Buffers holding out-of-band asynchronous data transfers must explicitly release allocations on request timeout to avoid creeping GPU memory exhaustion.

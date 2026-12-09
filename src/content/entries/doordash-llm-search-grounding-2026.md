---
title: How DoorDash Reduced LLM Search Costs by 98% Without Losing Accuracy
url: https://careersatdoordash.com/blog/how-doordash-reduced-llm-search-costs-by-98-without-losing-accuracy/
archiveUrl: https://web.archive.org/web/20261206074354/https://careersatdoordash.com/blog/how-doordash-reduced-llm-search-costs-by-98-without-losing-accuracy/
company: DoorDash
publishedAt: 2026-10-29
addedAt: 2026-12-08
kind: architecture
domains: [commerce, ai, infra, search]
tags: [llm, grounding, web-search, mcp, caching, evals, cost]
difficulty: intermediate
tldr: DoorDash moved web search out of the model provider's API into its own shared gateway with pluggable providers and caching, matching native accuracy on search-intent queries at over 98% lower search cost.
---

DoorDash uses LLMs to work out what an ambiguous search means: is "450 north" a restaurant, or a brewery whose drinks belong under Alcohol? The model checks the catalogue and the web before deciding. Turning on a model provider's built-in web search was easy, but it hid every retrieval decision inside one API call. The team couldn't change search provider without touching the model integration. Two agents asking the same question paid for two searches. Nobody could see what search cost or how long it took.

Built-in search also changed how the models behaved. Many of these LLM calls sit in the middle of a pipeline, and their answers are parsed as JSON, a fixed label or yes/no. With search on, models often wrapped the answer in "Based on the search results…". On one public benchmark, Claude Sonnet 4 with native search broke an explicit "answer only" instruction 78% of the time.

So DoorDash built Decoupled Search Grounding (DSG), a shared gateway that agents call as an MCP-compatible tool. Behind it are interchangeable search providers such as Serper, Exa, Tavily and BrightData, with native search as just another option. Adding a provider is a YAML adapter, not code. Each query is normalised, then checked against an exact cache and a semantic cache. Only on a miss does it go to a provider, falling back to the next one on timeouts or errors. Results come back as a structured tool response (title, URL, snippet), which keeps the model's output format clean. Every request logs which provider answered, whether the cache hit, latency and cost.

On DoorDash's real search-intent workload, DSG with Serper matched or slightly beat native Gemini search: 93.9% against 93.4% on general retail queries. Search cost fell from $7.90 to $0.11 per thousand queries. A warm cache hit 99.4% of queries and cut latency by 68%. Results past six per query added little accuracy. The team is candid about limits. Native search still wins on very fresh, news-like questions. Multi-step questions gain little from a single search. And depending on outside search vendors brings its own risks.

## Key lessons

- Keep retrieval separate from reasoning, so you can change the model, the search provider or the cache without touching the others.
- A shared gateway lets every agent reuse the same cache and the same tuning.
- Built-in tools can quietly break output formats; return evidence as structured tool results instead.
- Measure cost, latency and accuracy per workload. Native search is still the better choice where freshness matters most.

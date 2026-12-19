---
title: How we built raven-1 to evaluate million-token agent trajectories
url: https://www.langchain.com/blog/how-we-built-raven-1-million-token-trajectories
archiveUrl: https://web.archive.org/web/20261217011736/https://www.langchain.com/blog/how-we-built-raven-1-million-token-trajectories
company: LangChain
publishedAt: 2026-12-16
addedAt: 2026-12-17
kind: architecture
domains: [ai, ml, performance]
tags: [llm-evaluation, agents, mixture-of-experts, distillation, inference-cost, long-context]
difficulty: deep-dive
tldr: LangChain evaluates agent traces of up to 5 million tokens by having a tiny model pick the relevant chunks before a trimmed mixture-of-experts model answers, sizing both from a serving-cost target.
---

Agent sessions can run to hundreds of thousands or millions of tokens, which makes judging them with a large model slow, expensive and lossy: traces get truncated to fit, results are hard to trace back to specific steps, and teams end up sampling rather than checking every session. LangChain's raven-1 rests on one observation: only a small part of a trace matters for any given question, so finding the relevant parts can be separated from reasoning about them.

A 70-million-parameter projection model reads the whole trace in 128-token chunks and scores each against the evaluation questions. The top chunks are kept, in their original order, until the decision model's context is full; in one example a 23,300-token trace shrank to 1,400. The team had tried simpler options first: fixed rules that keep the start and end of messages, and a small model writing extraction programs, which did better but couldn't see the trace it was filtering. The decision model is a mixture-of-experts model with 8 of its 40 layers removed, fine-tuned on about 385,000 question-and-answer pairs. It uses fewer experts per token on the trace than on the questions, reads the trace once and reuses that work for every question, and returns evidence that points back to exact places in the original trace.

The models were sized backwards from a cost target. A GPU price, its throughput and the expected share of busy time give a token-rate requirement, and roughly two operations per active parameter per token turns that into a ceiling on active parameters, which ruled out a dense 27-billion-parameter model. On LangChain's own benchmark of traces from six internal agents, raven-1 scored 77.3 against 85.3 for the best frontier model, at a modelled cost about 450 times lower, and pulled ahead of similar-priced options on traces over a million tokens. The benchmark, questions and pricing are LangChain's own, and the post launches a paid product.

## Key lessons

- When only a small part of a huge input matters, use a cheap model to select it and spend the expensive model on the selection.
- A filter that can read the data beats one that has to guess what's relevant without seeing it.
- Work backwards from a cost-per-token target to a compute budget per token before choosing a model.
- When many questions share one large input, process the input once and reuse that work for every question.
- Return evidence that links answers to the exact source passages, so results can be checked and debugged.

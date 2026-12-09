---
title: Shipping DoorDash's First Production Transformer for Homepage Store Ranking
url: https://careersatdoordash.com/blog/homepage-store-ranking-transformer/
company: DoorDash
publishedAt: 2026-11-11
addedAt: 2026-12-08
kind: architecture
domains: [commerce, ml, ai, search]
tags: [recommendations, ranking, transformers, personalisation, feature-engineering]
difficulty: deep-dive
tldr: DoorDash added a transformer over each customer's ordered click and order history to its homepage store ranker, shrinking the model 94% to fit existing serving and lifting orders most among infrequent customers.
---

DoorDash's homepage is put together in stages: one finds nearby candidate stores, then a store ranker scores how relevant each one is to this customer right now, then later steps arrange stores into carousels and carousels into the page. For years the ranker was a multi-task neural network that predicted clicks and orders together. It saw a customer's history only as summaries such as counts, recency and averaged embeddings. That loses order and timing: the model might know someone likes coffee and tacos, but not that coffee is a weekend-morning habit and tacos a weekday dinner.

Before adding a transformer, the team spent quarters on the data. They rebuilt attribution to follow a customer's whole journey across the app, from seeing a store to delivery, and turned click and order histories into sequences with time context. Clicks were capped at 500 to keep feature fetching fast. Noisy numeric features were mapped to about a hundred percentile buckets, each with a small learned embedding, which held up better in production than raw values. Two details mattered: compute percentiles without the mass of zero values, and bucket only the most important features, since each one adds input size and latency.

The transformer went in as one more branch of the existing model, not a replacement. It reads the ordered history with self-attention, so related events reinforce each other: two sushi orders count for more than one pizza click. Its output joins the store and request features before the existing prediction heads. The model had to run on the existing serving infrastructure, and that constraint helped. A modern transformer block (SwiGLU, RMSNorm, pre-normalisation) ranked better. Hashing store IDs by frequency and sharing embedding tables cut the model from about 160 million parameters to 10 million while ranking better offline.

Offline accuracy rose 1.15%, a large step for this model. A three-week global A/B test raised order rates and the rate of first orders from new merchants. Gains were biggest for infrequent customers and those new to a category, who have the least history to summarise. DoorDash is now working towards generative recommendation that predicts a customer's next action.

## Key lessons

- Summary features lose order and timing; sequence models help most for the users you know least about.
- Get the data right first: full-journey labels and clean sequences mattered as much as the model.
- Add a new component as a branch of a working model instead of replacing it, so the launch stays low-risk.
- Serving limits can push better design: hashing IDs and sharing embedding tables made the model 94% smaller and more accurate.

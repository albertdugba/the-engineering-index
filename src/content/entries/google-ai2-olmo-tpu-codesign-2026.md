---
title: Co-designing fully open frontier AI on Cloud TPUs with Ai2
url: https://cloud.google.com/blog/products/ai-machine-learning/co-designing-the-next-olmo-model-on-google-cloud-tpus/
archiveUrl: https://web.archive.org/web/20261219141035/https://cloud.google.com/blog/products/ai-machine-learning/co-designing-the-next-olmo-model-on-google-cloud-tpus
company: Google
publishedAt: 2026-12-18
addedAt: 2026-12-19
kind: architecture
domains: [ai, ml, performance, cloud]
tags: [tpu, mixture-of-experts, jax, maxtext, model-training, mfu]
difficulty: deep-dive
tldr: Google Cloud and Ai2 shaped the next open Olmo model around TPU hardware, tripling chip utilisation and training 14 trillion tokens on 3,072 TPU v4 chips in under 18 days.
---

The Allen Institute for AI (Ai2) and Google Cloud trained the next version of Olmo, Ai2's fully open model, from scratch on Cloud TPUs. Ai2 owned the architecture, data, recipe and evaluations; Google supplied TPU v4 capacity and tuned its open-source training stack (JAX, MaxText, custom Pallas kernels and Cloud Pathways). The model is a hybrid mixture-of-experts with 72.6 billion parameters, of which 4.1 billion are active for each token. Before mid-training it scored 7.7 points higher than the dense Olmo 3 32B on Ai2's 35-task base evaluation while using about 70% less pretraining compute.

The interesting part is that the model was adjusted to the hardware before training began. Ablation studies changed four things while keeping the core design: half as many experts, each twice as wide, with half as many active per token (same compute, less routing); a wider shared expert; fewer, larger attention heads that line up with the 256×256 matrix units of the newer Ironwood chips; and a higher ratio of the cheaper linear-attention layers to full-attention layers, which cut long-context memory by about a third with no loss of quality. Combined with custom kernels and better sharding, model FLOPs utilisation, the share of the chips' peak maths actually used, rose from 10.6% on the first port to 31.8% on 3,072 chips.

Before the full run the team checked that the JAX version produced matching loss curves and evaluations to Ai2's PyTorch code on the same data. Pretraining then ran on one slice of 3,072 chips controlled as a single job across 768 hosts, finishing 14 trillion tokens in 17.8 days. About 96% of active hours went on productive steps; when optical links degraded, a resilient mode kept training going at somewhat lower utilisation instead of stopping. Long-context and multimodal mid-training and fine-tuning ran on the same slice, and reinforcement learning is in progress ahead of a full open release in early 2027. Because experts specialise by domain, keeping 32 of 256 cuts the weights by 85% while retaining most of the measured quality. The post is written by Google and promotes Cloud TPUs.

## Key lessons

- Shape a model's dimensions to the hardware it will run on before training starts; small changes to layer widths and head sizes can multiply utilisation.
- Verify a port to a new framework by matching loss curves and evaluations on identical data before spending a large training budget.
- Measure goodput, the share of time spent on useful steps, and design for degraded hardware so a run slows down rather than stops.

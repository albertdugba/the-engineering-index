---
title: "Inside the AI datacenter: How Microsoft and NVIDIA engineer for scale"
seoTitle: Microsoft and NVIDIA AI datacenter architecture
url: https://azure.microsoft.com/en-us/blog/inside-the-ai-datacenter-how-microsoft-and-nvidia-engineer-for-scale/
archiveUrl: https://web.archive.org/web/20261222203505/https://azure.microsoft.com/en-us/blog/inside-the-ai-datacenter-how-microsoft-and-nvidia-engineer-for-scale/
company: Microsoft
publishedAt: 2026-12-17
addedAt: 2026-12-22
kind: architecture
domains: [infra, ai, cloud]
tags: [nvidia, gpus, nvlink, liquid-cooling, azure]
difficulty: intro
tldr: Microsoft and NVIDIA co-engineer physical datacenters, liquid-cooling systems, and NVLink rack architectures to run frontier AI models across massive GPU clusters.
---

Modern frontier AI models require infrastructure designed as an integrated system across silicon, cooling, power, networking, and software. Microsoft and NVIDIA partner to co-design AI datacenters rather than treating hardware components independently, targeting the extreme compute and communication demands of trillion-parameter and mixture-of-experts workloads.

At the rack level, designs connect 72 GPUs over high-bandwidth NVLink fabrics, allowing distributed model experts to communicate with real-time performance. For facilities, Microsoft shifted from retrofitting GPUs into air-cooled buildings to purpose-built liquid-cooled datacenters, such as the Fairwater facilities in Wisconsin and Atlanta, engineered around thermal constraints and flat networking fabrics capable of joining hundreds of thousands of GPUs.

The article is a high-level overview accompanying Azure's Catalyst promotional documentary series. It also highlights Microsoft's software platform layers and readiness for upcoming hardware such as the NVIDIA Vera Rubin NVL72 platform.

## Key lessons

- Frontier model scale requires treating the datacenter as a single unified system across power, cooling, silicon, and network topologies.
- Mixture-of-experts architectures require rack-scale high-bandwidth fabrics so distributed model weights can communicate without latency penalties.
- Scaling dense GPU deployments demands purpose-built liquid-cooled facilities to handle thermal dissipation that air cooling cannot support.

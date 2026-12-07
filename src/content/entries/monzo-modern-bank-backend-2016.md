---
title: Building a modern bank backend
url: https://monzo.com/blog/2016/09/19/building-a-modern-bank-backend
archiveUrl: https://web.archive.org/web/20261027112913/https://monzo.com/blog/2016/09/19/building-a-modern-bank-backend
lastChecked: 2026-12-07
company: Monzo
publishedAt: 2016-09-19
addedAt: 2026-12-07
kind: architecture
domains: [fintech, infra]
tags: [microservices, kubernetes, go, banking, rpc]
difficulty: intro
tldr: How a startup bank chose microservices, Go and a cluster scheduler from day one, and moved from Mesos to Kubernetes.
---

Most startups begin with a single application and split it up later. Monzo, building a bank from scratch, chose distributed microservices from the start, reasoning that a bank needs to stay available and scale without big rewrites.

The post covers the building blocks: Go as the main service language (while keeping the option of others), containers placed onto machines by a cluster scheduler instead of hand-assigning services to hosts, a move from Mesos and Marathon to Kubernetes after about a year, and a shared RPC layer handling communication between services. It's a short, readable snapshot of early fintech architecture, and the post itself notes it reflected the system at the time it was written.

## Key lessons

- For a regulated, always-on product, early architecture choices are hard to undo, so the trade-offs deserve thought.
- Cluster schedulers remove a whole class of manual work in placing services on machines.
- A consistent RPC layer is what makes many small services workable.
- Treat dated architecture posts as snapshots: the reasoning ages better than the tool choices.

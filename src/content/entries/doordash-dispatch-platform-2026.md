---
title: How DoorDash Built a Next-Generation Real-Time Dispatch Platform
url: https://careersatdoordash.com/blog/how-doordash-built-a-next-generation-real-time-dispatch-platform/
archiveUrl: https://web.archive.org/web/20261209165150/https://careersatdoordash.com/blog/how-doordash-built-a-next-generation-real-time-dispatch-platform/
company: DoorDash
publishedAt: 2026-10-20
addedAt: 2026-12-08
kind: architecture
domains: [commerce, infra, ml, performance]
tags: [dispatch, distributed-systems, optimisation, shadow-testing, reinforcement-learning, grpc]
difficulty: intermediate
tldr: DoorDash split its monolithic dispatch engine into a stateful coordinator and stateless compute workers, cutting peak runs from minutes to under 20 seconds and lifting throughput tenfold.
---

DoorDash's dispatch engine matches Dashers to orders every few seconds, across thousands of local markets, where food goes cold if the match is slow. The old engine was a single service that held state, business rules and the heavy maths together. Its core algorithms grew roughly with the square of the number of orders and couriers, so at peaks like a Friday dinner rush or the Super Bowl, demand reached nearly four times what it could process. Runs stretched to minutes, and by the time a "best" answer came out, the couriers had already moved and new orders had arrived. The engine fell back on cruder heuristics just when it mattered most.

Adding machines wasn't enough on its own. Dispatch isn't a stateless web workload: split the problem carelessly and batching quality drops, or the bottleneck just moves to the code that merges the pieces. So the team separated coordination from computation. A stateful, highly available coordinator owns the network's state and the business rules. A pool of stateless workers only runs the routing maths and model inference. On each tick the coordinator sends every worker just the slice of state it needs, over gRPC, instead of broadcasting everything.

That fixed the infrastructure, but not the quadratic maths. For that, the coordinator breaks the global problem into dense local clusters that workers solve in parallel, then a reconciliation step merges the answers across cluster edges so quality holds up. Rollout started in shadow mode: live traffic went to both engines, the old one made the real decisions, and the new one's output was compared side by side. Switchback experiments with fallbacks came next.

The new platform keeps over 99.96% of runs under 20 seconds at peak, handles about ten times the throughput, and stayed above 99.99% available through Super Bowl traffic. It also made room for machine learning in the loop. Small models run inside each worker on ONNX in single-digit milliseconds, heavier ones on a separate serving cluster. That is how DoorDash later added reinforcement-learning agents that tune the speed-versus-batching trade-off store by store.

## Key lessons

- When the work grows faster than linearly, more hardware only delays the problem; change the shape of the computation.
- Separate the stateful part that coordinates from the stateless part that computes, so each can scale on its own.
- Partitioning an interconnected problem needs a merge step, or quality quietly drops at the boundaries.
- Shadow traffic through the old and new systems side by side is the safest way to replace something on the critical path.
- In real-time systems a late answer is a wrong answer: latency is part of correctness.

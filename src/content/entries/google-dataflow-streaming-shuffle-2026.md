---
title: 'Under the hood of Dataflow Streaming: Rebuilding shuffle delivery and state commits'
url: https://cloud.google.com/blog/products/data-analytics/how-dataflow-streaming-engine-rebuilt-shuffle-and-state-commits/
archiveUrl: https://web.archive.org/web/20261216081653/https://cloud.google.com/blog/products/data-analytics/how-dataflow-streaming-engine-rebuilt-shuffle-and-state-commits
company: Google
publishedAt: 2026-12-15
addedAt: 2026-12-17
kind: architecture
domains: [data, cloud, performance]
tags: [dataflow, apache-beam, stream-processing, exactly-once, head-of-line-blocking, backpressure]
difficulty: deep-dive
tldr: Dataflow replaced one RPC per bundle with long-lived streams between workers, and split each key range's commits into sub-shards so a hot key no longer stalls its neighbours.
---

In Dataflow's streaming shuffle, events for the same key are routed to one worker and processed exactly once; nearly every message in a streaming pipeline crosses it. Two steps were bottlenecks. Each bundle of messages sent between backend workers used its own RPC, so big jobs opened huge numbers of concurrent connections, each with setup cost and buffers. When a receiver was overloaded it rejected bundles and senders retried them, which burned CPU and caused memory spikes on exactly the machines already struggling.

The fix was one long-lived, two-way stream per sender and receiver pair for each pair of connected stages. Flow control on the stream now applies backpressure before the receiver is swamped. Bundles arrive in order, so they carry fewer identifiers, but each is acknowledged as soon as its results are committed, so a slow key doesn't hold up faster ones. When sender and receiver share a machine, the stream skips the network. Google reports steadier memory, faster recovery of backlogs and watermarks after spikes, and less backend CPU.

The second change targets state commits. Each worker owns ranges of keys and could have only one batch of commits in flight per range, so one slow key (a hot key, a large write or a slow storage partition) delayed every other key in the range. Each range is now split into sub-shards that commit independently, and the count can change on a running pipeline. Tail and median latency improve, but maximum latency doesn't: a hot key is still only as fast as that one key. Both changes are on by default; the post ends with advice on using Dataflow's own features to benefit from them.

## Key lessons

- One connection per unit of work multiplies fast at scale; long-lived streams with flow control cut both overhead and retry storms.
- Rejecting work under load and letting senders retry wastes the most effort exactly when a system is short of it. Backpressure is cheaper.
- Commit in order for simplicity, but acknowledge out of order so slow items don't block fast ones.
- Partition queues finely enough that one hot or slow key can only delay its own small slice.
- Isolation limits the damage from a hot key but doesn't make that key faster; key design still matters.

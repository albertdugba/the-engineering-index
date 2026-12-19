---
title: 'From Batch to Streaming: Reusing a Migration Methodology at Meta Scale'
url: https://engineering.fb.com/2026/12/14/data-infrastructure/from-batch-to-streaming-reusing-a-migration-methodology-at-meta-scale/
archiveUrl: https://web.archive.org/web/20261216083104/https://engineering.fb.com/2026/12/14/data-infrastructure/from-batch-to-streaming-reusing-a-migration-methodology-at-meta-scale/
company: Meta
publishedAt: 2026-12-14
addedAt: 2026-12-17
kind: migration
domains: [data, databases, ml]
tags: [stream-processing, rocksdb, shadow-testing, cutover, rollback, data-validation]
difficulty: deep-dive
tldr: Meta moved hundreds of live ads-ranking stream pipelines from a remote key-value store to local RocksDB state, reusing a batch migration playbook but rebuilding cutover, validation and rollback for streams.
---

Meta's ads-ranking signals, such as how often someone engaged with a kind of ad in the past week, are computed by stateful streaming pipelines on its XStream platform. Their state lived in ZippyDB, a remote key-value store, so every lookup and update was a network call and capacity was reserved per shard for peak load. Streaming access is highly local, so the platform team moved each pipeline's state onto local disk in RocksDB, backed up periodically to cloud storage. The hard part was moving hundreds of live pipelines without downtime or subtly wrong output.

The team reused the playbook from an earlier batch migration: each job goes through shadow, reverse shadow and cleanup, is promoted only after days of clean checks, is driven by a command-line tool with a shared dashboard, and moves in planned batches. Batches were grouped by how much history a pipeline needs (a week to a month), because a new copy starts empty and can't be judged until it has warmed up. What had to be rebuilt was anything to do with time. Cutover uses event time, not wall-clock time: the old pipeline writes only results for windows ending before the cutover and the new one only after, so every result has exactly one owner however far behind either pipeline is.

Validation couldn't demand an exact match, because two live pipelines are always seconds apart. Values are compared only where both wrote the same user at nearly the same moment, with up to 2% allowed to differ per hour, a figure set from 30 days of measurements on healthy pipelines. Everything else is checked for presence and write volume. A key lesson: "not enough data" had to become its own verdict, because comparing two empty sets looks like a pass. Rollback is prepared in advance: the old pipeline keeps a full backup, keeps running as a dry run after cutover, and a backfill job repairs anything the new pipeline wrote. The team now plans a shared framework where each migration supplies only its promotion checks and its forward and back steps.

## Key lessons

- Keep the old system running, fully up to date, until the very last step, so rolling back never needs a rebuild.
- In streaming systems, define handovers by event time so processing lag can't create gaps or double writes.
- Set tolerance thresholds from measurements of healthy runs, not from intuition.
- Make "not enough data to judge" an explicit outcome; checks that pass on empty input will wave broken jobs through.
- Check volume and coverage as well as values, since a copy that silently drops output can still match on what it does write.

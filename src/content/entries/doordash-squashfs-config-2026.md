---
title: Overhauling DoorDash's Runtime Configuration Value Distribution with SquashFS
url: https://careersatdoordash.com/blog/overhauling-doordashs-runtime-configuration-value-distribution-with-squashfs/
archiveUrl: https://web.archive.org/web/20261209164234/https://careersatdoordash.com/blog/overhauling-doordashs-runtime-configuration-value-distribution-with-squashfs/
company: DoorDash
publishedAt: 2026-10-30
addedAt: 2026-12-08
kind: migration
domains: [commerce, infra, cloud]
tags: [kubernetes, feature-flags, configuration, squashfs, linux, aws]
difficulty: intermediate
tldr: Unpacking tens of thousands of config files onto every Kubernetes node kept timing out, so DoorDash mounted a compressed SquashFS image instead, cutting update time from 30-second timeouts to under 200 ms.
---

DoorDash's feature flags, experiments and operational switches are delivered as runtime config values. Each one is a file. A DaemonSet on every Kubernetes node polled S3 for a new .tar.gz of all the values, unpacked it into a fresh directory on the node, and flipped a symlink to the new version. Services just read files under one path, helped by the kernel's page cache and their own in-memory cache. A failed download never replaced a good version, so the worst case was stale values, not missing ones. Every node got every value, so pods could be scheduled anywhere.

That worked until the archive grew from hundreds of values to tens of thousands. Writing that many files at once saturated the nodes' EBS disks. The 15-second timeout for downloading and unpacking was hit constantly; raising it to 30 seconds bought only a few days. Slow config delivery matters most during incidents, when a flag flip is how you mitigate. The real waste was clear: each update unpacked everything onto every node, while each service read only a handful of values.

The team needed reads about as fast as native files, near-zero downtime, and no change to how thousands of services read their config. They compared several options and chose SquashFS, a compressed read-only filesystem. Benchmarks on real config data favoured LZ4 compression with 128 KB blocks, putting first-byte reads within a few microseconds of plain ext4. Now the DaemonSet downloads one image and mounts it as a loop device instead of unpacking it. Linux decompresses only the blocks a service actually reads. Kubernetes mount propagation makes each new mount visible to running pods, so nothing restarts, and the symlink swap and old-version cleanup work as before. Old versions are unmounted lazily, so a read in progress always finishes.

Services moved over in announced batches across several months, then the .tar.gz path was retired. Update time fell more than 100-fold, from regular 30-second timeouts to under 200 ms on average. Average disk operations per node fell more than fivefold, and peak DaemonSet CPU halved.

## Key lessons

- If every consumer only reads a small slice, stop materialising the whole dataset eagerly; decompress on demand.
- Raising a timeout that keeps being hit buys days, not a fix. Look at what's growing.
- Keep the interface services already use. Swapping what backs a path is far easier than changing thousands of callers.
- Design config delivery so failure means stale, never missing, values.

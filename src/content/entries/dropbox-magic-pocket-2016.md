---
title: Inside the Magic Pocket
url: https://dropbox.tech/infrastructure/inside-the-magic-pocket
archiveUrl: https://web.archive.org/web/20261109151652/https://dropbox.tech/infrastructure/inside-the-magic-pocket
company: Dropbox
publishedAt: 2016-05-06
addedAt: 2026-12-07
kind: architecture
domains: [data, infra, cloud]
tags: [storage, exabyte-scale, erasure-coding, mysql, cloud-exit]
difficulty: deep-dive
tldr: The design of Dropbox's own exabyte-scale storage system, built to move user files off Amazon S3 and onto its own hardware.
---

Magic Pocket is the storage system Dropbox built to hold users' files on its own hardware instead of Amazon S3. This post, the first in a series, explains the design.

Files are split into blocks of up to 4 MB that are encrypted, compressed and never changed. Blocks are grouped into 1 GB buckets. New data is copied to several machines, and older buckets are erasure-coded to save space. Every block lives in at least two geographic zones, with the copy to the second zone meant to finish within a second of upload. Each zone is divided into cells of about 50 PB, and a single storage machine holds over a petabyte.

Some choices are deliberately unglamorous. The index of where each block lives is sharded MySQL, not a custom database, because Dropbox already ran thousands of MySQL servers and knew how. Each cell has one coordinator handling repairs, rather than a consensus protocol, which keeps it simpler to reason about. Capping cell size limits how much any one failure can affect.

## Key lessons

- Make stored data immutable and keep changes in a metadata layer; it simplifies everything else.
- Use technology your team already runs well, even if something newer looks more elegant.
- Avoid consensus protocols where a simpler, fault-tolerant coordinator will do.
- Cap the size of failure domains so one problem can't spread across the system.

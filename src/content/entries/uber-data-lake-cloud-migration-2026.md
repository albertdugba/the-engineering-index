---
title: How Uber Migrated 1.5 Million cores and 750 Petabytes of Datalake to the Cloud
url: https://www.uber.com/us/en/blog/uber-data-lake/
archiveUrl: https://web.archive.org/web/20261219034631/https://www.uber.com/us/en/blog/uber-data-lake/
company: Uber
publishedAt: 2026-12-14
addedAt: 2026-12-17
kind: migration
domains: [data, cloud, infra]
tags: [hadoop, hdfs, gcs, hybrid-cloud, replication, hive-metastore]
difficulty: deep-dive
tldr: Over three years Uber moved its whole batch data lake from on-prem Hadoop to Google Cloud by running two lakes as one, with a shared namespace and a single writable copy of each dataset.
---

Uber moved 750 PB of data and 1.5 million cores of batch compute from on-prem Hadoop to Google Cloud, finishing in November 2026. The work went zone by zone across seven on-prem zones, each with a fixed shutdown date, under a fixed cloud budget and a limited network link, while production kept running. The unit of planning was a compute pool, because a zone can only be shut down once every pool in it is empty. Pools don't follow data lineage, though, so the migration cut across the dependency graph and any job could depend on data in either place.

To make that safe, Uber ran a hybrid lake. Federated Hive metastores in both environments gave one namespace, so Spark and Presto queried tables by name wherever the data lived. Each dataset was either replicated or read remotely, chosen by comparing bytes read across the boundary with bytes changed: widely read, rarely changed data got a replica, and large, frequently rewritten data was read remotely. Exactly one environment could write each dataset. Replication was asynchronous, so scheduled pipelines were held, for a bounded time, until their inputs were fresh, and the heaviest readers were moved to the cloud first to spare the network link.

Thousands of pipelines assumed HDFS, so the platform closed the gap instead of each team. Spark used a committer that works through a manifest instead of directory renames, and a proxy file system rewrote hard-coded HDFS paths at runtime from a mapping service. Each zone's plan came from an optimisation model that met capacity targets within network limits while duplicating as little as possible. Pipelines sharing an output dataset moved together as a batch: dry run, replicate, pause between scheduled runs, switch write authority, resume in the cloud, with rollback if anything failed. Uber reports replication lag under two minutes at P90, and about 99% of pipelines moved with no change from their owners.

## Key lessons

- Plan a migration around the unit you need to free, such as a zone or pool, and design the platform to tolerate the messy dependencies that creates.
- Decide whether to replicate or read remotely per dataset, from how much is read versus how much changes.
- Give every dataset a single writable home during a hybrid period; concurrent writes in two places can't be reconciled at scale.
- With asynchronous replication, hold scheduled jobs until their inputs are fresh rather than letting stale data flow downstream.
- Fix storage differences once in the platform, with committers and path translation, instead of asking every team to change their code.

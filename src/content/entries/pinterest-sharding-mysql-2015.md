---
title: "Sharding Pinterest: how we scaled our MySQL fleet"
url: https://medium.com/pinterest-engineering/sharding-pinterest-how-we-scaled-our-mysql-fleet-3f341e96ca6f
archiveUrl: https://web.archive.org/web/20251114010638/https://medium.com/pinterest-engineering/sharding-pinterest-how-we-scaled-our-mysql-fleet-3f341e96ca6f
company: Pinterest
publishedAt: 2015-08-17
addedAt: 2026-12-07
kind: architecture
domains: [databases]
tags: [mysql, sharding, ids, zookeeper, scaling]
difficulty: intermediate
tldr: After newer databases kept failing under hypergrowth, Pinterest sharded plain MySQL, encoding each object's shard into its 64-bit ID so data never has to move.
---

In 2011 Pinterest was growing faster than almost any startup before it, and every part of its infrastructure was over capacity. Several of the newer NoSQL databases it tried failed badly. It went back to MySQL, mature and predictable, and sharded it. The design, launched in early 2012, was still in use when this was written.

The core idea is in the IDs. Every object gets a 64-bit ID containing its shard number, its type and its position within the shard's table, so any service can tell where an object lives just from its ID. Data never moves out of its shard; when a machine fills up, whole shards (separate MySQL databases) move to new machines. A small config of which shard ranges live on which hosts sits in ZooKeeper.

There are no joins across shards. Relationships, like the pins on a board, live in separate mapping tables, and objects are stored as JSON blobs in simple tables. Production only reads from primaries, never lagging replicas, to avoid confusing bugs. The author's advice to startups: avoid the fancy new database and just use MySQL.

## Key lessons

- Under extreme growth, boring and well-understood technology is an asset.
- Encoding the shard in the ID removes the need for a lookup service.
- Move whole shards, never individual rows.
- Read from primaries only; replica lag causes subtle bugs.

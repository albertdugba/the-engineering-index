---
title: 'Google Cloud Storage customers experienced elevated latencies and error rates when performing upload or write operations'
seoTitle: Google Cloud Storage outage in us-central1
url: https://status.cloud.google.com/incidents/mSFVt6PiP557bjRyYsut
archiveUrl: https://web.archive.org/web/20261130174851/https://status.cloud.google.com/incidents/mSFVt6PiP557bjRyYsut
company: Google
publishedAt: 2026-10-14
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, data, ops-sre]
tags: [gcp, storage, load-balancing, capacity, rollback, staged-rollout]
difficulty: intermediate
tldr: 'A load-balancing optimisation sent most Cloud Storage writes in us-central1 to a few backend nodes and exhausted them. Writes failed or crawled for 12.5 hours, and an incomplete rollback brought it back the next day.'
incident:
  date: 2026-10-08
  duration: about 18 hours over two days
  severity: major
  rootCause: 'A traffic-sorting optimisation in Cloud Storage''s load-balancing layer bypassed capacity-aware routing and concentrated writes on a small set of backend nodes. A metadata database issue added errors, and the next day''s recurrence came from an incomplete rollback of an upload-planner feature.'
  impact: 'Uploads and writes to Cloud Storage in us-central1 returned HTTP 503 errors and timed out, and successful writes were much slower, for 12.5 hours on 8 October and 5.7 hours in us-central1-b on 9 October.'
---
Cloud Storage spreads writes across many backend storage nodes, with routing that knows how full each node is. An optimisation to how the load-balancing layer sorts traffic bypassed that capacity-aware routing. In us-central1, one of Google's busiest regions, most write traffic ended up on a small set of nodes, and they ran out of capacity. From 11:00 UTC on 8 October, uploads and writes failed with HTTP 503 errors or timed out, and the writes that worked were much slower. A separate problem in a metadata database added errors for part of the time.

Engineers drained traffic from the most overloaded nodes, disabled the optimisation and rolled back a recent metadata database update, and the first occurrence ended at 23:30 UTC, after 12.5 hours. Emergency capacity wasn't an option, because the region was already near its limits. The next day the problem returned in us-central1-b for 5 h 41 m, because an upload-planner feature hadn't been fully rolled back. More draining and a full revert of the load-balancing change ended it.

Google's follow-ups: validate load-balancing changes in smaller regions before large ones, enforce capacity limits so routing can never skip them, and move data out of very full storage cells faster.

## Key lessons

- An optimisation that changes where traffic goes is a capacity change. Roll it out like one.
- Try routing changes in small regions first: big regions have the least spare room.
- Make sure a rollback is complete. A half-rolled-back change can bring the incident back.
- Keep capacity safeguards in a place no optimisation can route around.

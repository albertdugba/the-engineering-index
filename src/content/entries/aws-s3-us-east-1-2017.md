---
title: Summary of the Amazon S3 service disruption in the Northern Virginia (US-EAST-1) Region
seoTitle: AWS S3 outage in us-east-1
url: https://aws.amazon.com/message/41926/
archiveUrl: https://web.archive.org/web/20261125090723/https://aws.amazon.com/message/41926/
lastChecked: 2026-12-07
company: AWS
publishedAt: 2017-03-02
addedAt: 2026-12-07
kind: incident
domains: [cloud, data, ops-sre]
tags: [s3, us-east-1, human-error, playbook, restart]
difficulty: intro
tldr: A mistyped input to a routine playbook command removed far more S3 servers than intended, and the restart took hours.
incident:
  date: 2017-02-28
  severity: critical
  rootCause: A playbook command to remove a few billing-subsystem servers was given the wrong input and removed servers behind S3's index and placement subsystems.
  impact: S3 in us-east-1 was unavailable for hours, taking down many sites and AWS services that depended on it.
---

An S3 engineer was debugging slow billing processing and, following an established playbook, ran a command to remove a small number of servers. One input was entered incorrectly, and a much larger set was removed, including capacity for the index subsystem (which tracks the metadata and location of every object) and the placement subsystem (which allocates storage for new objects).

Both subsystems needed a full restart. They hadn't been fully restarted in the larger regions for years, and the safety checks and validation took longer than expected at S3's scale. Even the AWS status dashboard was affected, because it depended on S3.

## Key lessons

- Tools that remove capacity should do it slowly and refuse to drop below safe minimums.
- Rarely exercised recovery paths (like a full restart) get slower as systems grow; test them.
- Split big systems into smaller cells so a restart affects less at once.
- Your status page shouldn't depend on the service it reports on.

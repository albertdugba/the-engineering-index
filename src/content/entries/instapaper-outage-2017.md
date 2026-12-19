---
title: Instapaper outage cause & recovery
seoTitle: "Instapaper outage: MySQL 2 TB table limit"
url: https://medium.com/making-instapaper/instapaper-outage-cause-recovery-3c32a7e9cc5f
archiveUrl: https://web.archive.org/web/20260306053318/https://medium.com/making-instapaper/instapaper-outage-cause-recovery-3c32a7e9cc5f
company: Instapaper
publishedAt: 2017-02-14
addedAt: 2026-12-07
kind: postmortem
domains: [databases, cloud]
tags: [mysql, aws-rds, file-size-limits, backups, disaster-recovery]
difficulty: intro
tldr: Instapaper's main database table hit a hidden 2 TB file limit on AWS RDS, and because the backups shared the limit, the service was down for over a day.
incident:
  date: 2017-02-09
  duration: 31 hours of downtime, then five days to full recovery
  severity: critical
  rootCause: The bookmarks table exceeded a 2 TB file size limit that applied to RDS MySQL instances created before April 2014 on ext3; a later replica had silently inherited the limit.
  impact: Instapaper was fully down for 31 hours, then ran with limited access to older saved articles until full recovery five days later.
---

Instapaper's bookmarks table grew past 2 TB, and inserts started failing. The database was on Amazon RDS, where MySQL instances created before April 2014 used the ext3 filesystem with a 2 TB per-file limit. Instapaper had moved to a newer instance in 2015, but created it as a replica of the old one, so it quietly inherited the old filesystem and its limit. Nothing in the RDS console warned them, and whoever might have known had left the company years earlier.

The backups didn't help, because they were snapshots with the same limit. The only way out was a full dump and restore of a 2.5 TB database. Their first estimate (six to eight hours) was based on row counts, but older rows were much smaller than newer ones, so the dump took far longer. After 31 hours they brought the service back with recent articles only, then spent days importing everything into a new instance, helped by AWS engineers and Pinterest's SRE team.

It's an honest, readable account of how a small team gets caught by a limit nobody knew about.

## Key lessons

- Managed services still have limits you inherit; know what's under the hood, including how old it is.
- Test restores, and check whether backups share the failure you're protecting against.
- Estimate recovery time from data size, not row counts.
- Plan a degraded mode (here, recent data only) so you can come back sooner.

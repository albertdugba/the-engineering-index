---
title: Accounting for the Basecamp 3 outage on June 27, 2022
seoTitle: Basecamp 3 database outage
url: https://updates.37signals.com/post/accounting-for-the-basecamp-3-outage-on-june-27-2022
archiveUrl: https://web.archive.org/web/20250401034223/https://updates.37signals.com/post/accounting-for-the-basecamp-3-outage-on-june-27-2022
company: 37signals
publishedAt: 2022-07-08
addedAt: 2027-01-01
kind: postmortem
domains: [databases, ops-sre, performance]
tags: [lock-contention, tipping-point, failover, query-timeouts, scheduled-jobs]
difficulty: intermediate
tldr: A burst of top-of-the-hour notification queries pushed Basecamp 3's main database past a tipping point, and it jammed again soon after a clean failover.
incident:
  date: 2022-06-27
  duration: 103 minutes of downtime over nearly three hours
  severity: critical
  rootCause: No single cause was found. Steady growth had brought the primary database close to its limits, and a rush of heavy queries at 13:00 UTC, when scheduled notifications go out in bulk, set off lock contention that fed on itself.
  impact: Basecamp 3 slowed to a crawl and then went down, twice, on a Monday morning in the US. No data was lost, and HEY and the older Basecamp versions were unaffected.
---

At 13:00 UTC Basecamp 3 sends out scheduled reminders and reports in large batches. On this Monday the queries behind them started waiting on the same internal database locks. New queries kept arriving and opening new connections, which queued on those locks too, and within 30 seconds the primary database had gone from healthy to making almost no progress. It hadn't crashed; it was spending its effort coordinating thousands of waiting threads.

The first fixes didn't work. Pausing features such as progress report emails slowed the pile-up but couldn't clear it. Killing stuck queries made it worse, because each one had to roll back its transaction, which needed the same locks. The team then failed over to a replica, which went smoothly and brought the app back, until the new primary jammed in much the same way. What held was putting the app into maintenance mode, setting hard limits on how long a query could run, and turning features back on one at a time. The all-clear came at 15:49 UTC.

37signals looked for one culprit and says it didn't find one. A review of the past year's metrics did turn up several slow regressions that had added load without triggering an alert. Its fixes reduce the risk from several sides: query time limits, lower concurrency, fewer parallel workers for scheduled jobs, spreading those jobs over several minutes, and moving bursty reads to replicas. It also planned better visibility into database locks, practice drills for a jammed database, and quarterly reviews to catch gradual slowdowns.

## Key lessons

- Set hard query time limits before you need them; letting some queries fail is better than letting them all queue.
- Spread scheduled work out, because load spikes at the top of the hour use up your safety margin.
- Failing over doesn't help if the load that broke the first database follows you to the second.
- Killing stuck queries can add load, since rolling back needs locks too.
- Review performance trends regularly; slow regressions rarely trigger an alert on their own.

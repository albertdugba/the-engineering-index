---
title: "GitHub availability report: October 2026"
seoTitle: GitHub write outages
url: https://blog.github.com/news-insights/company-news/github-availability-report-october-2026/
archiveUrl: https://web.archive.org/web/20261202104817/https://blog.github.com/news-insights/company-news/github-availability-report-october-2026/
company: GitHub
publishedAt: 2026-11-12
addedAt: 2026-12-07
kind: incident
domains: [ops-sre, databases, infra]
tags: [databases, leader-election, maintenance, routing, stale-state]
difficulty: intermediate
tldr: A replacement machine with outdated records became leader of GitHub's database write routing and sent writes to retired servers, twice in one day, because an automated task ignored a pause.
incident:
  date: 2026-10-07
  duration: two write outages of roughly 10 minutes each
  severity: major
  rootCause: During maintenance, a newly added routing coordinator started with stale records pointing at retired database servers, won leader election and published those routes; an automated maintenance task later ignored a pause and triggered the same election again.
  impact: Up to about 9% of web and API requests failed during each outage, affecting more than 12,000 organisations; no saved data was lost.
---

GitHub's monthly availability reports cover every significant incident; this one's main story is two short write outages on 7 October 2026.

During routine maintenance, GitHub replaced a machine in the cluster that decides where database writes go. The new machine started with outdated records that still listed retired database servers. When it won the leader election, it published routes that sent writes for several core databases to servers that no longer existed. The routes passed validation and took effect immediately. Writes recovered when a machine with correct records took over, and the team paused automated maintenance.

Two hours later it happened again. An automated maintenance task didn't respect the pause, triggered another election, and the same not-yet-removed machine won. Reads were largely fine throughout, and failed writes succeeded when retried. The fixes are straightforward: clean up records when retiring servers, gate new routing machines more carefully, validate routes more strictly, and make every maintenance path honour a pause. The report also covers several smaller incidents that month.

## Key lessons

- New members of a cluster should prove their state is current before they can lead.
- Remove references to retired servers when you retire them, not later.
- A pause must stop every piece of automation, not most of it.
- Validate routing changes against reality (do these servers exist?) before applying them.

---
title: "Incident review: API and Dashboard outage on 10 October 2017"
seoTitle: GoCardless Postgres failover outage
url: https://gocardless.com/blog/incident-review-api-and-dashboard-outage-on-10th-october/
archiveUrl: https://web.archive.org/web/20261130174851/https://gocardless.com/blog/incident-review-api-and-dashboard-outage-on-10th-october
company: GoCardless
publishedAt: 2017-12-06
addedAt: 2026-12-08
kind: postmortem
domains: [fintech, databases, ops-sre]
tags: [postgres, pacemaker, failover, high-availability, game-days]
difficulty: deep-dive
tldr: A disk failure should have caused a one-minute Postgres failover, but the cluster manager refused to promote the replica and GoCardless was down for nearly two hours.
incident:
  date: 2017-10-10
  duration: 1 hour 50 minutes
  severity: major
  rootCause: The primary database's disk array failed, and a combination of Pacemaker settings stopped the automated failover from promoting the synchronous replica.
  impact: The GoCardless API and dashboard were completely unavailable, and every request in that window failed.
---

GoCardless ran Postgres with Pacemaker managing automatic failover, which in normal failures took a minute or two. On this afternoon the primary's RAID controller lost several disks at once and its filesystem went read-only. The replica was healthy and up to date, but Pacemaker would not promote it.

For about an hour engineers tried to coax the cluster manager into failing over, while it kept undoing their changes. In the end they promoted the replica by hand and pointed the applications at it directly. Afterwards, the team rebuilt the cluster in Docker to reproduce the failure and traced it to an unusual combination of Pacemaker rules. They decided to move to a new cluster rather than keep relying on the old automation.

## Key lessons

- Automated failover is a system of its own that needs testing against real failure modes.
- Practise manual recovery in game days, so you know how to take over when the automation won't.
- Reproducing an incident in a local copy of the cluster can explain behaviour that production hides.
- Combinations of individually sensible settings can block failover in ways no one designed.

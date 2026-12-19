---
title: Postmortem of database outage of January 31
seoTitle: GitLab database deletion outage
url: https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/
archiveUrl: https://web.archive.org/web/20261202112917/https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/
lastChecked: 2026-12-07
company: GitLab
publishedAt: 2017-02-10
addedAt: 2026-12-07
kind: postmortem
domains: [databases, ops-sre]
tags: [postgresql, backups, replication, human-error, data-loss]
difficulty: intermediate
tldr: While fighting replication lag, an engineer wiped the primary database's data directory, and almost every backup method turned out not to work.
incident:
  date: 2017-01-31
  duration: about 18 hours to restore
  severity: critical
  rootCause: Data directory deleted on the primary instead of the secondary, with broken or unverified backups.
  impact: Roughly 6 hours of database changes lost (about 5,000 projects, 5,000 comments and 700 new accounts).
---

GitLab.com was under load from spam and its PostgreSQL replica had fallen behind. While trying to rebuild replication late at night, an engineer ran a deletion on what they believed was the secondary. It was the primary.

The recovery is the real lesson. GitLab had several backup mechanisms on paper, including daily `pg_dump` uploads, disk snapshots and replication, but the dumps had been silently failing and other options weren't usable. The data was ultimately restored from a staging snapshot taken by hand about six hours earlier, and copying it back over slow network disks took around 18 hours. The team livestreamed the recovery and published the whole timeline.

## Key lessons

- A backup you have never restored is not a backup. Test restores regularly and alert when backups fail.
- Make it obvious which host you're on: distinct prompts, colours and hostnames for production primaries.
- Tired engineers at night under pressure will make mistakes; design procedures that tolerate them.
- Radical transparency during an incident built trust rather than destroying it.

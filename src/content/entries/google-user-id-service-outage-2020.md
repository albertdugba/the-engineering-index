---
title: Google Cloud Infrastructure Components Incident 20013
seoTitle: Google login outage (User ID Service)
url: https://status.cloud.google.com/incident/zall/20013
archiveUrl: https://web.archive.org/web/20261129151023/https://status.cloud.google.com/incident/zall/20013
company: Google
publishedAt: 2020-12-18
addedAt: 2026-12-08
kind: postmortem
domains: [cloud, security, infra]
tags: [authentication, quotas, migration, paxos, global-outage]
difficulty: intermediate
tldr: A half-finished quota migration made Google's User ID Service report zero usage, so automation cut its quota and sign-in failed across Gmail, YouTube and Google Cloud.
incident:
  date: 2020-12-14
  duration: about 47 minutes, with some services affected longer
  severity: critical
  rootCause: The old quota system kept reporting the User ID Service's usage as zero after it moved to a new system, so when a grace period expired, automation slashed its quota and the account database could no longer write.
  impact: Nearly all Google services that need a signed-in account failed, including Gmail, YouTube, Workspace and Cloud Console, along with parts of BigQuery, Cloud Storage and GKE.
---

Google's User ID Service handles sign-in and account lookups for almost every Google product. It was being moved to a new quota system, but part of the old system kept running and kept reporting the service's usage as zero. Nothing happened at first, because quota changes had a grace period. When that grace period ran out weeks later, automation lowered the quota for the account database to match the reported usage.

With too little quota, the database leader could not write, so account data went stale. For security reasons the service refuses to answer with stale data, so authentication failed worldwide. Engineers found the cause and disabled quota enforcement within about 40 minutes, but some products took longer to recover because errors had been cached, and Google's own support tools were down too, which delayed customer updates.

## Key lessons

- Migrations that leave old and new systems running side by side need checks that they agree.
- Automation that can sharply cut capacity for a critical service should be slow, limited and alarmed.
- A delay like a grace period can hide a mistake until long after the change that caused it.
- Keep the tools you use to talk to customers independent of the systems that might fail.

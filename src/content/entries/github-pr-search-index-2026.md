---
title: 'Incomplete pull request results in repositories'
seoTitle: GitHub pull request search incident
url: https://www.githubstatus.com/incidents/x69zbgdyfzg0
archiveUrl: https://web.archive.org/web/20261121040701/https://www.githubstatus.com/incidents/x69zbgdyfzg0
company: GitHub
publishedAt: 2026-05-01
addedAt: 2026-12-09
kind: incident
domains: [search, data, ops-sre]
tags: [elasticsearch, repair-job, guardrails, reindex, data-loss]
difficulty: intro
tldr: 'A repair job meant for one repository ran without its safety flags and removed about 1.8 billion pull requests (about half) from GitHub''s search index. Pull request lists were incomplete for about 62 hours.'
incident:
  date: 2026-04-28
  duration: about 62 hours
  severity: major
  rootCause: 'A manual repair job was run from the production console without its safety flags. Its database query was scoped to one repository, but the Elasticsearch side treated the minimum and maximum PR IDs as one range, so it marked unrelated pull requests for deletion.'
  impact: 'About 1.79 billion pull request documents, roughly 49% of the index, dropped out of search, so pull request lists and searches were incomplete. The pull requests themselves were never lost.'
---
GitHub keeps pull requests in MySQL and indexes them in Elasticsearch for search and for the pull request list pages. On 28 April an engineer ran a repair job from the production console to fix the index for one repository, without the safety flags it normally runs with. The job's database query was limited to that repository, but the reconciliation against Elasticsearch wasn't. It took the lowest and highest pull request IDs it saw as one continuous range, and anything in that range that didn't match was deleted. That removed about 1.79 billion pull request documents, roughly half the index.

The pull requests were fine; only search lost them, so pull request lists and searches across GitHub came back incomplete. Opening, updating and merging still worked, as did the API and the gh CLI. Monitoring didn't catch it, because the service was up and fast: it was just missing results. GitHub found it about 10 minutes after customers started reporting it.

Recovery ran three ways at once: a MySQL-backed fallback for the busiest repositories, a snapshot restore and reindex, and a banner on pull request pages. Over 99% of pull requests were back by the evening of 29 April, and the incident closed on 1 May, about 62 hours after it started. GitHub's fixes: make the database and search scopes match by design, block destructive operations unless explicitly turned on, add guardrails to manual repair jobs and the production console, test reconciliation more, and alert on unusual deletion patterns.

## Key lessons

- Safe defaults matter most on the tools people run by hand in production.
- When a job touches two systems, scope both sides the same way, by construction.
- Monitor correctness, not only availability: a fast answer with half the data missing is still an outage.
- Alert on unusual deletes, not just errors.

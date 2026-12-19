---
title: Post-incident review on the Atlassian April 2022 outage
seoTitle: "Atlassian outage that deleted 775 customers' sites"
url: https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage
archiveUrl: https://web.archive.org/web/20261201131204/https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage
lastChecked: 2026-12-07
company: Atlassian
publishedAt: 2022-04-30
addedAt: 2026-12-07
kind: postmortem
domains: [cloud, data, ops-sre]
tags: [deletion-script, multi-tenant, restore, communication, human-error]
difficulty: intermediate
tldr: A cleanup script was given site IDs instead of app IDs and deleted 775 customers' entire cloud sites; some took 14 days to restore.
incident:
  date: 2022-04-05
  duration: up to 14 days
  severity: critical
  rootCause: The team running a deletion script was handed whole-site IDs instead of app IDs, and the deletion API accepted either without warning.
  impact: 775 customers lost access to Jira, Confluence and other products, some for two weeks.
---

Atlassian needed to remove a legacy standalone app from customer sites. One team requested the deletion and another ran it using an existing script. Because of a communication gap, the list contained the IDs of the customers' *entire cloud sites* rather than the app. The API behind the script accepted both kinds of ID and assumed the input was right.

Atlassian could restore data, but its tooling was built for restoring one site at a time, not hundreds of multi-product sites at once. Restoration was largely manual at first, and customers were restored in batches over about two weeks. The review is candid about the slow, inconsistent customer communication, too.

## Key lessons

- Destructive APIs should be specific about what they accept and confirm the blast radius before acting.
- Hand-offs between teams are a classic failure point; make requests unambiguous and verifiable.
- Test restoring at the scale of your worst plausible failure, not just a single customer.
- Customer communication is part of incident response, not something to sort out afterwards.

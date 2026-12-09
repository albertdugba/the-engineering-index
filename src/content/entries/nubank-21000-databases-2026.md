---
title: How Nubank distributes infrastructure ownership to operate more than 21 thousand databases with a lean team
url: https://building.nu.com/how-nubank-distributes-infrastructure-ownership-to-operate-more-than-21-thousand-databases-with-a-lean-team/
archiveUrl: https://web.archive.org/web/20261207231412/https://building.nu.com/how-nubank-distributes-infrastructure-ownership-to-operate-more-than-21-thousand-databases-with-a-lean-team/
company: Nubank
publishedAt: 2026-07-01
addedAt: 2026-12-07
kind: practice
domains: [fintech, databases, infra]
tags: [databases, ownership, platform-engineering, lifecycle, backups]
difficulty: intro
tldr: Five engineers run more than 21,000 production databases at Nubank by making every team own its databases and automating their whole life cycle, from creation to deletion.
---

Nubank, the Latin American digital bank, runs more than 21,000 production databases across Brazil, Mexico and Colombia, and only five engineers run the database layer. This write-up of a conference talk explains how.

The core idea is that ownership is required, not optional. Every infrastructure change has to state the resource, the owning team, a named owner and the desired configuration. Teams describe what they need in a declarative repository, and a set of internal tools handles the rest. One decides where each database goes. Another keeps a live inventory of what's actually in use, not just what was created. Another flags databases that look abandoned and asks their owners on Slack; about 89% of those archive requests are approved. A last tool handles backups, retention and deletion, following each country's rules (up to ten years of backups in Brazil), keeping a 35-day safety window before anything is gone for good, and regularly testing that backups can be restored.

Nubank reports more than six months without infrastructure crashes and no critical database incidents in the previous year.

## Key lessons

- Make ownership a required field when infrastructure is created, not something you chase later.
- Track what's actually used, separately from what was provisioned.
- Automate clean-up, but keep a safety window before anything is deleted.
- A backup you haven't restored isn't a backup.

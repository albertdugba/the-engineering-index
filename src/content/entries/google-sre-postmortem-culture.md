---
title: "Postmortem culture: learning from failure (Site Reliability Engineering, chapter 15)"
url: https://sre.google/sre-book/postmortem-culture/
archiveUrl: https://web.archive.org/web/20261203192739/https://sre.google/sre-book/postmortem-culture/
lastChecked: 2026-12-07
company: Google
publishedAt: 2016-04-01
addedAt: 2026-12-07
kind: practice
domains: [ops-sre]
tags: [blameless, postmortems, incident-review, culture, sre-book]
difficulty: intro
tldr: Google's guide to blameless postmortems, from when to write one to how to review and share them so the whole company learns.
---

This chapter of Google's *Site Reliability Engineering* book is the standard reference for how to write postmortems, and it's a good place to start before reading the incident write-ups elsewhere in this library.

It covers when a postmortem is required (set criteria in advance, such as user-visible downtime or data loss), what goes in one (impact, timeline, actions taken, root causes, follow-up actions), and why it must be blameless: focus on the systems and processes that let a mistake happen, not the person who made it. It also describes review by senior engineers, sharing postmortems widely, and ways to reward people for writing them.

## Key lessons

- Agree in advance what triggers a postmortem so it isn't a judgement call under pressure.
- Blamelessness isn't softness: people only report honestly when it's safe to.
- A postmortem without owned, tracked follow-up actions is just a story.
- Share postmortems widely; other teams learn from your incidents too.

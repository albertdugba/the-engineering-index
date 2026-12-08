---
title: "Goodbye microservices: from 100s of problem children to 1 superstar"
url: https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices
archiveUrl: https://web.archive.org/web/20261125201608/https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices
company: Segment
publishedAt: 2018-07-10
addedAt: 2026-12-07
kind: architecture
domains: [infra, data]
tags: [microservices, monolith, queues, testing, head-of-line-blocking]
difficulty: intro
tldr: Segment split its event pipeline into a service per destination, drowned in the overhead, and merged them back into one service, with the reasoning both ways.
---

Segment sends customer data to over a hundred third-party tools. Originally every event went into one shared queue. When one destination was slow, retries clogged the queue and delayed every other destination: classic head-of-line blocking.

The fix was a service and a queue per destination. It solved the blocking problem but created another: around 140 services, each with its own copies of shared libraries that slowly drifted apart, its own deploys and its own scaling. Three engineers ended up spending most of their time keeping it running instead of improving it.

So Segment merged them back into one service. The key step was making tests independent of the real partner APIs by recording and replaying their traffic, which made the full test suite fast and reliable. With one codebase, shared libraries stayed in sync and changes went out once. The post is frank about the trade-off: one service means weaker isolation between destinations, which they had to mitigate in other ways.

## Key lessons

- Microservices solve specific problems and carry real operational cost; count both.
- Many services sharing libraries tend to drift onto different versions.
- Tests that depend on live external services slow everything down; record and replay instead.
- Revisit an architecture when its costs outgrow the problem it solved.

---
title: The Netflix Simian Army
url: https://netflixtechblog.com/the-netflix-simian-army-16e57fbab116
archiveUrl: https://web.archive.org/web/20261203194237/https://netflixtechblog.com/the-netflix-simian-army-16e57fbab116
lastChecked: 2026-12-07
company: Netflix
publishedAt: 2011-07-19
addedAt: 2026-12-07
kind: practice
domains: [ops-sre, cloud]
tags: [chaos-engineering, chaos-monkey, resilience, aws, fault-injection]
difficulty: intro
tldr: The post that introduced Chaos Monkey and its siblings, and with them the idea of breaking production on purpose.
---

After moving to AWS, Netflix decided the best way to be sure its systems survived failure was to cause failures deliberately and regularly. Chaos Monkey randomly shuts down production instances, and the post introduces a whole "Simian Army" built on the same idea.

Among them: Latency Monkey adds artificial delays to simulate degraded dependencies, Conformity Monkey finds and shuts down instances that don't follow best practices, and Chaos Gorilla simulates losing an entire AWS availability zone. Crucially, the experiments run during the business day, while engineers are watching and ready to respond, so weaknesses surface on Netflix's terms instead of at 3am.

## Key lessons

- If failure is inevitable, practise it deliberately and often.
- Run experiments when people are around to watch and fix problems.
- Test at several levels of failure: an instance, a slow dependency, a whole zone.
- Automated checks for best practices prevent problems before chaos finds them.

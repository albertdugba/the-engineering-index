---
title: Outage Postmortem - July 20, 2016
seoTitle: Stack Overflow regex outage
url: https://stackstatus.tumblr.com/post/147710624694/outage-postmortem-july-20-2016
archiveUrl: https://web.archive.org/web/20260325093346/https://stackstatus.tumblr.com/post/147710624694/outage-postmortem-july-20-2016
company: Stack Overflow
publishedAt: 2016-07-20
addedAt: 2026-12-08
kind: postmortem
domains: [ops-sre, infra]
tags: [regex, backtracking, health-checks, load-balancer]
difficulty: intro
tldr: A post with 20,000 spaces made a trim regex take quadratic time on Stack Overflow's homepage, and because the homepage was the health check, every server was pulled.
incident:
  date: 2016-07-20
  duration: 34 minutes
  severity: major
  rootCause: A regex meant to trim whitespace backtracked quadratically on a post with about 20,000 consecutive spaces, slowing the homepage that load balancers used as their health check.
  impact: Stack Overflow was unavailable across the whole site.
---

A single malformed post contained around 20,000 whitespace characters in a row. Stack Overflow used a regular expression to trim whitespace from the start and end of lines, and the end-anchored half of that pattern had to retry from every starting position, so the work grew with the square of the input: around 200 million character checks for one post. The post appeared on the homepage, so every homepage view paid that cost.

That alone would have made the homepage slow. What turned it into a full outage was the load balancer, which used the homepage as its health check. As the homepage slowed, the load balancer decided every web server was unhealthy and took them all out of rotation. The team found the cause in ten minutes and replaced the regex with a simple substring function.

## Key lessons

- Regexes on user input can be slow without being catastrophic; quadratic is enough to hurt.
- Health checks should test whether a server can serve, not run your most expensive page.
- Have a way to override health checks when they're the thing taking you down.
- A short checklist for outages, including when to post a status update, saves time when it matters.

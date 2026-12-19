---
title: Summary of Heroku June 10 outage
seoTitle: Heroku outage
url: https://www.heroku.com/blog/summary-of-june-10-outage/
archiveUrl: https://web.archive.org/web/20261102123403/https://www.heroku.com/blog/summary-of-june-10-outage/
company: Heroku
publishedAt: 2025-06-15
addedAt: 2026-12-07
kind: postmortem
domains: [cloud, infra, ops-sre]
tags: [os-updates, networking, immutable-infrastructure, status-pages]
difficulty: intro
tldr: An automatic OS update that should have been disabled restarted networking on Heroku's hosts and wiped their routes, leaving many customers' apps down for up to a day.
incident:
  date: 2025-06-10
  duration: about 24 hours
  severity: major
  rootCause: An automated OS package update ran on production hosts despite being meant to be disabled, restarting the networking service, which only applied its routes at first boot.
  impact: Apps on affected hosts, especially in Private Spaces, lost outbound connectivity; many customers had up to 24 hours of downtime, and Heroku's own dashboard and status page went down too.
---

On 10 June 2025 Heroku apps started failing to make outbound connections. It took most of the day to work out why: an automatic operating system update, which was supposed to be disabled, had run on production hosts and restarted their networking service. That service used an old script that set up network routes only when a machine first booted, so after the restart the routes were simply gone.

Diagnosis was slow partly because Heroku's internal tools and status page ran on the same affected infrastructure, so the team was working half blind and couldn't easily tell customers what was happening; updates went out on X instead. Once the update was found, Heroku had the vendor revoke the token that allowed automatic updates, then recycled the whole fleet.

The same root cause as Datadog's 2023 outage: an unattended OS update changing networking under a running system. Heroku's fixes: no changes to production outside the normal deployment process, networking that restores itself after a restart, and status and communication tools that don't depend on the platform they report on.

## Key lessons

- Production hosts should be immutable; turn off automatic updates and change things only through deploys.
- Anything set up at boot should survive a service restart.
- Your status page and incident tools must not share fate with the system they describe.
- Have break-glass access and fleet-wide diagnostics ready before you need them.

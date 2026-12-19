---
title: "Canva incident report: API Gateway outage"
seoTitle: Canva API Gateway outage
url: https://www.canva.dev/blog/engineering/canva-incident-report-api-gateway-outage/
archiveUrl: https://web.archive.org/web/20261119114527/https://www.canva.dev/blog/engineering/canva-incident-report-api-gateway-outage/
company: Canva
publishedAt: 2024-12-20
addedAt: 2026-12-07
kind: postmortem
domains: [ops-sre, cloud, networking]
tags: [thundering-herd, api-gateway, cdn, canary-releases, load-shedding]
difficulty: intermediate
tldr: A slow JavaScript download held back 270,000 requests, which then all hit Canva's API gateway at once and knocked the site offline for nearly an hour.
incident:
  date: 2024-11-12
  duration: about 52 minutes
  severity: critical
  rootCause: A thundering herd of queued requests overwhelmed the API Gateway, which was already weakened by a lock-contention bug in a telemetry library, and the containers ran out of memory faster than autoscaling could add more.
  impact: canva.com was unavailable worldwide for about 52 minutes.
---

On 12 November 2024 Canva deployed a new version of its editor. At the same moment, a network path inside Cloudflare between Singapore and Ashburn was losing up to 66% of packets, so one JavaScript file took up to 20 minutes to download for some users. The CDN merged identical requests, so more than 270,000 browsers were waiting on the same download. When it finally completed, they all called Canva's API at once: about 1.5 million requests a second, three times the normal peak.

The API Gateway might have coped, but a recent telemetry library change had introduced lock contention that cut each task's throughput. Memory grew, the Linux OOM killer terminated containers within two minutes, and autoscaling couldn't keep up. The team blocked all traffic at the CDN, then let it back in gradually by region with rate limits.

The post is precise about the gaps. The canary release watched error rates, but requests that never complete don't produce errors, so the canary didn't stop the rollout. A fix for the telemetry bug already existed but wasn't rushed out.

## Key lessons

- Canary checks need a "did it finish?" signal, not only error rates.
- Anything that makes many clients wait on one thing can release them all at once; design for the herd.
- Expedite fixes for known performance regressions, even when they look minor.
- Practise blocking traffic and restoring it gradually before you need to.

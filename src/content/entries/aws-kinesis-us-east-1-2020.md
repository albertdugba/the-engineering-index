---
title: Summary of the Amazon Kinesis Event in the Northern Virginia (US-EAST-1) Region
seoTitle: AWS Kinesis outage in us-east-1
url: https://aws.amazon.com/message/11201/
archiveUrl: https://web.archive.org/web/20260902131800/https://aws.amazon.com/message/11201/
company: AWS
publishedAt: 2020-11-28
addedAt: 2026-12-08
kind: postmortem
domains: [cloud, data, ops-sre]
tags: [kinesis, capacity, thread-limits, cascading-failure, status-page, cellular-architecture]
difficulty: deep-dive
tldr: Adding servers to Kinesis pushed every front-end machine past an operating system thread limit, breaking Kinesis and the AWS services built on it for most of a day.
incident:
  date: 2020-11-25
  duration: about 17 hours
  severity: critical
  rootCause: Each Kinesis front-end server kept a thread per peer, so a small capacity addition took every server over the OS thread limit and broke the shard-map caches they needed to route requests.
  impact: Kinesis Data Streams failed in us-east-1, and Cognito, CloudWatch, Lambda, EventBridge, ECS and EKS were degraded, along with many customer sites.
---

The trigger looked harmless: adding a small amount of capacity to the Kinesis front-end fleet. But every front-end server talks to every other one using its own thread, so adding servers raised the thread count on all of them at once. They crossed an operating system limit, could no longer build the shard maps they use to route requests, and Kinesis stopped working.

Finding the cause was hard because errors showed up everywhere, and memory pressure looked like the culprit at first. Fixing it was slow too: servers could only be restarted a few hundred per hour, since restarting faster would make them fail health checks while rebuilding their caches. Other AWS services that use Kinesis, such as Cognito and CloudWatch, failed alongside it. Even the AWS status page was hard to update, because its backup tool depended on Cognito.

## Key lessons

- Designs where every server talks to every other server hit limits as the fleet grows; know where those limits are.
- Alarm on resources like threads and file descriptors well before the hard limit.
- Split large fleets into cells so one bad change can't affect all of them at once.
- Your status page and incident tools must not depend on the systems they report on.

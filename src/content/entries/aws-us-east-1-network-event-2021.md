---
title: Summary of the AWS service event in the Northern Virginia (US-EAST-1) Region
seoTitle: AWS us-east-1 network outage
url: https://aws.amazon.com/message/12721/
archiveUrl: https://web.archive.org/web/20261119013819/https://aws.amazon.com/message/12721/
lastChecked: 2026-12-07
company: AWS
publishedAt: 2021-12-10
addedAt: 2026-12-07
kind: incident
domains: [cloud, networking, ops-sre]
tags: [us-east-1, congestion, retries, internal-network, monitoring]
difficulty: intermediate
tldr: An automated scaling activity set off a surge of connections between AWS's internal and main networks, and the congestion blinded its own monitoring.
incident:
  date: 2021-12-07
  severity: critical
  rootCause: Automated capacity scaling triggered unexpected client behaviour and a connection surge that congested devices between AWS's internal and main networks; a latent bug stopped clients from backing off.
  impact: Widespread errors for AWS services and customer applications in us-east-1, plus loss of real-time monitoring and internal DNS problems.
---

AWS runs most of its foundational services, including monitoring, internal DNS, authorisation and parts of the EC2 control plane, on an internal network separate from the main AWS network. An automated activity to scale one service in the main network caused a large number of clients in the internal network to open connections at once.

The devices linking the two networks were overwhelmed. Clients were designed to back off when that happens, but a latent issue stopped them, so retries made the congestion persistent. Because monitoring lived on the congested network, engineers lost the real-time data they needed to find the problem, and recovery came in stages: first moving internal DNS traffic off the congested paths, then working through the rest.

## Key lessons

- Retry and back-off logic is a safety system; it needs testing under real congestion, not just in theory.
- Monitoring that shares fate with the thing it monitors will fail exactly when you need it.
- Automated scaling actions can be incident triggers; pause them when the system is unhealthy.
- Separating networks only isolates failures if the links between them can't become a choke point.

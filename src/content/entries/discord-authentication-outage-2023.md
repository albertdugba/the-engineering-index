---
title: "25% or 6 to 4: The 11/6/23 Authentication Outage"
seoTitle: Discord login outage
url: https://discord.com/blog/authentication-outage
archiveUrl: https://web.archive.org/web/20260927221438/https://discord.com/blog/authentication-outage
company: Discord
publishedAt: 2023-11-15
addedAt: 2026-12-08
kind: postmortem
domains: [databases, infra, ops-sre]
tags: [scylladb, os-upgrade, disk-degradation, retry-storm, capacity]
difficulty: intermediate
tldr: An OS upgrade drained one zone of Discord's small auth database while a node in another zone had a quietly failing disk, and logins collapsed for 50 minutes.
incident:
  date: 2023-11-06
  duration: about 50 minutes
  severity: major
  rootCause: An underprovisioned four-node ScyllaDB cluster lost one zone to a planned upgrade while another node's degraded NVMe disk slowed it badly, and client retries piled on.
  impact: Successful responses fell to about 25%, and users could not log in, connect, read or send messages.
---

Discord was upgrading the operating system on its authentication database cluster one zone at a time. When the script drained a zone, the remaining nodes had to carry the load, and one of them had a degraded local disk that made it much slower than it looked. There had been a hint earlier, when that node rebuilt its RAID array slowly, but it was put down to a quirk.

The cluster was small, so losing one zone and slowing another was enough to fail most requests, and application retries made it worse. Restarting nodes would have broken quorum, and the upgrade script had already detached the drained zone's data disks, so the team had to wait for rebuilds. Turning off typing indicators and read receipts brought back about half of users in the meantime, and a misleading error message briefly sent the investigation the wrong way.

## Key lessons

- A cluster that can't lose a zone plus a little extra is underprovisioned, however healthy it looks.
- Disks often degrade gradually; detect slow devices, not just dead ones.
- Upgrades should check health signals like cache hit rates before moving to the next step.
- Non-essential features make good load-shedding levers during an incident.

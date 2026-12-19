---
title: "You've Got (Too Much) Mail: Behind the Scenes of the 3/25/26 Voice Outage"
seoTitle: Discord voice outage
url: https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
archiveUrl: https://web.archive.org/web/20261102192515/https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
company: Discord
publishedAt: 2026-04-29
addedAt: 2026-12-08
kind: postmortem
domains: [infra, ops-sre]
tags: [elixir, erlang, kubernetes, thundering-herd, rate-limiting, cascading-failure]
difficulty: deep-dive
tldr: Resizing pods during a Kubernetes migration dropped 17% of Discord sessions at once, and the reconnect flood backed up the mailboxes of the services that set up voice calls.
incident:
  date: 2026-03-25
  duration: about 3 hours 17 minutes
  severity: major
  rootCause: A pod resize terminated half the session pods in one zone before they handed off, and the mass reconnect overwhelmed rate limits that hadn't been retuned, until supervisor mailboxes in the voice syncers backed up and dropped them from the hash ring.
  impact: Users mostly could not start or join voice and video calls, and about 17% of sessions were ended abruptly.
---

As part of moving to Kubernetes, Discord resized the pods that hold user sessions: fewer, bigger pods. Kubernetes stopped half of them in one zone at once, and a safety check meant they didn't hand their sessions off gracefully in time. Around 17% of sessions ended abruptly, and all those clients reconnected together.

That surge rippled outward. Rate limits on starting sessions hadn't been retuned after the migration, gateways in one zone ran out of memory, and the load reached the small fleet of voice syncers that match calls to media servers. In those Elixir services, supervisor processes fell behind on their mailboxes, the syncers stopped renewing their place in the hash ring, and voice calls couldn't be set up. Restarting them all at once caused another thundering herd, so recovery came from rate limiting, extra capacity and careful targeted restarts.

## Key lessons

- Scaling down a stateful service needs a guard that waits for work to drain, enforced by the platform.
- Retune rate limits whenever capacity or topology changes, or they stop protecting you.
- In actor systems, watch mailbox sizes; a single backed-up supervisor can stall a whole service.
- Restart recovering services gradually, because a full restart can recreate the surge that broke them.

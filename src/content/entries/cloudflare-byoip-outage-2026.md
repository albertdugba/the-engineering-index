---
title: Cloudflare outage on February 20, 2026
seoTitle: Cloudflare BYOIP outage
url: https://blog.cloudflare.com/cloudflare-outage-february-20-2026/
archiveUrl: https://web.archive.org/web/20261201070607/https://blog.cloudflare.com/cloudflare-outage-february-20-2026/
company: Cloudflare
publishedAt: 2026-02-21
addedAt: 2026-12-07
kind: postmortem
domains: [networking, ops-sre]
tags: [bgp, automation, api-design, empty-string, byoip]
difficulty: intermediate
tldr: A new clean-up job asked an API for prefixes "pending deletion" with an empty value, got back every customer-owned IP range, and started withdrawing them from the internet.
incident:
  date: 2026-02-20
  duration: about 6 hours
  severity: major
  rootCause: A new automated clean-up task called the Addressing API with an empty pending_delete flag, which the API treated as "all BYOIP prefixes", so the task deleted live prefixes and their service bindings.
  impact: About 25% of the 4,306 customer-owned (BYOIP) IP prefixes were withdrawn from the internet, cutting off those customers' services; about 300 had to be restored by hand.
---

Some Cloudflare customers bring their own IP address ranges (BYOIP), which Cloudflare announces to the internet for them. Removing one used to be a manual step. In February 2026 Cloudflare automated it with a background task that regularly asks its internal API for prefixes marked "pending deletion" and removes them.

The task sent the flag with no value. The API read the empty string as "no filter", returned every BYOIP prefix, and the task began withdrawing them and deleting their configuration. An engineer stopped it after about 50 minutes. Staging ran on mock data, and tests covered customers' own requests, not a background job changing data on its own.

Recovery had two speeds. Customers who had only lost their route announcements could restore them from the dashboard within the hour. Customers whose configuration had been deleted needed a fix rolled out to every edge server, and about 300 prefixes were restored by hand; the last came back after about six hours. The fixes form part of Cloudflare's "fail small" programme: typed API flags instead of strings, snapshots of production config that can be rolled back, and a circuit breaker that halts changes that are too fast or too broad.

## Key lessons

- An empty value should never mean "everything"; type your API parameters.
- Background automation needs the same tests and guardrails as user-facing paths.
- Put a circuit breaker on mass changes: deleting a quarter of anything at once should stop itself.
- Keep snapshots of applied configuration so bad database changes can be rolled back quickly.

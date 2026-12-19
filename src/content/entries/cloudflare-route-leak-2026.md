---
title: 'Route leak incident on January 22, 2026'
seoTitle: Cloudflare BGP route leak
url: https://blog.cloudflare.com/route-leak-incident-january-22-2026/
archiveUrl: https://web.archive.org/web/20261016023347/https://blog.cloudflare.com/route-leak-incident-january-22-2026/
company: Cloudflare
publishedAt: 2026-01-23
addedAt: 2026-12-09
kind: postmortem
domains: [networking, ops-sre]
tags: [bgp, route-leak, automation, ipv6, config-deploys]
difficulty: intermediate
tldr: 'A routing-policy automation change on one Miami router left an over-broad term behind, and Cloudflare leaked internal IPv6 routes to its transit providers and peers for 25 minutes.'
incident:
  date: 2026-01-22
  duration: 25 minutes
  severity: major
  rootCause: 'A change meant to remove Bogota prefixes from Miami export policy deleted only the prefix-list matches. The leftover term matched all internal routes, including iBGP-learned ones, so internal IPv6 prefixes were advertised to peers and transit.'
  impact: 'Packet loss and higher latency for some IPv6 traffic, congestion on the Miami–Atlanta backbone, and about 12 Gbps of traffic dropped by firewall filters at peak.'
---
Cloudflare manages router policy with automation. On 22 January a change meant to stop exporting some Bogota prefixes from Miami removed the prefix-list conditions from an export term but left the term itself. What was left matched "route-type internal", which on Junos also covers routes learned over iBGP. When the automation ran on a Miami edge router at 20:25 UTC, that router began advertising Cloudflare's internal IPv6 routes to its transit providers and peers.

That pulled traffic toward Miami that didn't belong there. Some customers saw IPv6 packet loss and higher latency, the Miami–Atlanta backbone congested, and firewall filters dropped about 12 Gbps at peak. The network team started investigating at 20:40. An operator reverted the change by hand and paused the automation at 20:50, ending the leak after 25 minutes. The code change was reverted at 21:47 and automation resumed at 22:40.

Cloudflare points out the similarity to its 2020 leak. Its fixes: catch empty or overly broad policy terms in CI, add BGP community-based safeguards so routes learned from providers and peers can never be exported to them again, detect the effects of automated changes faster, and push for RFC 9234 BGP roles and ASPA, which stop leaks at the protocol level.

## Key lessons

- Deleting part of a rule can make it broader, not narrower. Check what a change matches after it's applied, not only what it removes.
- Add a final safety net that blocks the worst outcome (exporting peer routes to peers) whatever the policy above it says.
- Lint generated network config in CI for empty or catch-all terms.
- Automation that touches routers needs fast, visible links between "what just changed" and "what just broke".

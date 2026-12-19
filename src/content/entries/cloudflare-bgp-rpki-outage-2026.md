---
title: Observing BGP during an RPKI outage
seoTitle: RIPE NCC RPKI outage and its BGP impact
url: https://blog.cloudflare.com/bgp-during-rpki-outage/
archiveUrl: https://web.archive.org/web/20261219185518/https://blog.cloudflare.com/bgp-during-rpki-outage/
company: Cloudflare
publishedAt: 2026-12-18
addedAt: 2026-12-19
kind: incident
domains: [networking, security]
tags: [bgp, rpki, route-origin-validation, certificates, routinator, fail-open]
difficulty: deep-dive
tldr: RIPE NCC's renewed RPKI root certificate was published 15 minutes before it became valid, so many validators dropped Europe's route data, hidden bad routes reappeared and some good ones vanished.
incident:
  date: 2026-11-18
  severity: major
  rootCause: RIPE NCC's new RPKI trust anchor certificate entered publication about 15 minutes before its validity period began, and validators without the RFC 10097 safeguards, most notably Routinator, threw away everything beneath that root when they fetched the not-yet-valid certificate.
  impact: Networks relying on affected validators lost route origin data for RIPE-region address space. Thousands of normally rejected routes became visible, up to 85 valid prefixes became unreachable behind networks that reject unvalidated routes, and BGP update volume rose far above normal.
---

RPKI lets networks check that a route is announced by the network entitled to it. Each regional registry has a trust anchor certificate at the root of its tree, and validators download it first. On 18 November RIPE NCC renewed its certificate, but the new one started its publication at 14:10 UTC while its validity only began at 14:25. Validators that fetched it in that window received a certificate that wasn't valid yet. For other RPKI objects the rules say to keep using the last good copy when a fetch goes wrong, but no such rule existed for the trust anchor itself, so a bad root meant losing every route record below it. The risk had been reported to validator developers in 2022, and RFC 10097, which adds tiebreaking rules for exactly this case, was published on the day of the incident. rpki-client had the fix since mid-2024; Routinator, the most widely used validator, didn't, so many networks running it lost RIPE's data until they fetched the certificate again.

Cloudflare and RIPE NCC then studied what that did to routing, using RIPE's route collectors and only sessions that stayed up all day. Two effects were expected. Routes that are normally rejected as invalid fell back to "not found", which most networks accept, so thousands of them suddenly spread; many had the right origin but a more specific prefix than the record allows, probably traffic engineering or mistakes that RPKI normally keeps contained. Valid routes also fell to "not found", which should change nothing, but up to 85 of them disappeared because some upstream networks reject anything that isn't positively valid. And the volume of BGP updates rose far beyond the surrounding days, partly because some networks attach the validation result to routes as a BGP community and pass it on, so every change of state caused two waves of updates across the internet.

The authors' conclusions are about operating RPKI safely. Validators should implement RFC 10097, and running more than one validator implementation reduces the chance that a single bug removes a whole region. Networks should fail open, accepting both valid and not-found routes, so an RPKI failure doesn't become an outage. And networks should stop recording validation results in attributes that travel to other networks, as RFC 10102 advises, because it turns a local change into global churn.

## Key lessons

- Make the root of a trust chain at least as resilient as its leaves: define what clients do with an old good copy when the newest one fails to validate.
- Never publish a certificate before its validity period begins, and check timestamps as part of the release process.
- When a safety check depends on outside data, decide how it fails; failing open avoids turning the checker's outage into yours.
- Run more than one implementation of critical validators so one missing fix can't take out everything at once.
- Keep internal decisions out of data you pass to others, or every local change ripples outward.

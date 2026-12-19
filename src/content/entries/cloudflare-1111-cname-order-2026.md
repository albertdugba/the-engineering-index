---
title: 'What came first: the CNAME or the A record?'
seoTitle: Cloudflare 1.1.1.1 CNAME ordering bug
url: https://blog.cloudflare.com/cname-a-record-order-dns-standards/
archiveUrl: https://web.archive.org/web/20261204042542/https://blog.cloudflare.com/cname-a-record-order-dns-standards/
company: Cloudflare
publishedAt: 2026-01-14
addedAt: 2026-12-09
kind: postmortem
domains: [networking, ops-sre]
tags: [dns, resolver, rfc, ordering, release]
difficulty: intermediate
tldr: 'A memory-saving change to 1.1.1.1 started putting CNAME records after the final answer. Some DNS clients, including glibc and certain Cisco switches, then failed to resolve names until the release was reverted.'
incident:
  date: 2026-01-08
  duration: about 2 hours, until the revert finished
  severity: major
  rootCause: 'A cache change in Cloudflare''s 1.1.1.1 resolver appended CNAME records after the A/AAAA answers instead of before them. Clients that expect the CNAME chain first returned empty results.'
  impact: 'Some clients of 1.1.1.1 failed to resolve names. glibc getaddrinfo lookups came back empty, and three models of Cisco switch using 1.1.1.1 went into reboot loops.'
---
Cloudflare's public resolver, 1.1.1.1, often answers from a partly cached CNAME chain: it has the alias records cached and fetches the final address. In December 2025 an engineer changed how that merge works to save memory, and the new code appended the CNAME records after the A or AAAA answer instead of putting them first. Nothing in the tests checked the order, and the DNS standard (RFC 1034) only says the answer may "possibly" begin with the CNAME, so the change looked harmless.

The release reached 90% of servers at 17:40 UTC on 8 January. Some clients turned out to rely on the old order. glibc's `getaddrinfo` walks the answer expecting the CNAME first, so it returned nothing. Three models of Cisco switch configured to use 1.1.1.1 went into reboot loops. systemd-resolved coped fine. Cloudflare declared an incident at 18:19, started the revert at 18:27, and impact ended when it finished at 19:55.

Most of the post explains the standards history. Cloudflare has reverted the change for good, and has proposed an Internet-Draft (draft-jabley-dnsop-ordered-answer-section) so the order is written down rather than assumed.

## Key lessons

- If a protocol leaves something ambiguous, assume real clients depend on whatever you did before.
- Pin behaviour that clients rely on with tests, even when the spec doesn't require it.
- Test a resolver against the clients people actually run (glibc, embedded network gear), not only against the spec.
- A refactor for memory or speed can still change what goes over the wire.

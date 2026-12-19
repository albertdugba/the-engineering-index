---
title: 'Final Report: DNS Outage of 5 May 2026'
seoTitle: DENIC .de DNSSEC outage
url: https://blog.denic.de/en/final-report-dns-outage-of-5-may-2026/
archiveUrl: https://web.archive.org/web/20261121040702/https://blog.denic.de/en/final-report-dns-outage-of-5-may-2026/
company: DENIC
publishedAt: 2026-06-11
addedAt: 2026-12-09
kind: postmortem
domains: [networking, security, ops-sre]
tags: [dns, dnssec, key-rollover, hsm, testing, alerting]
difficulty: intermediate
tldr: 'A bug in the .de registry''s key-rollover software made a different signing key in each HSM, so most signatures failed and validating resolvers could not resolve .de domains for about three hours.'
incident:
  date: 2026-05-05
  duration: about 3 hours
  severity: critical
  rootCause: 'DENIC''s in-house rollover agent generated a separate key pair for each hardware security module instead of one shared pair, all with the same identifiers. Only one matched the published key, so about two-thirds of signatures failed validation.'
  impact: 'Validating DNS resolvers treated .de answers as bogus, so .de domains, even ones that don''t use DNSSEC, failed to resolve for about three hours. Some large resolver operators switched off validation for .de.'
---
DENIC runs .de, one of the world's largest country-code domains, and signs the zone with DNSSEC. Its signing keys live in three hardware security modules (HSMs), and an in-house "rollover agent" creates new keys and loads them in. On 5 May a bug in that agent made it generate a separate key pair for each HSM instead of loading one key pair into all three. All three keys carried the same identifiers, including the same key tag, but only one matched the public key DENIC published.

Each time the zone was re-signed, a record could be signed by any of the three HSMs, so only about a third of signatures checked out. Validating resolvers, which most large ISPs and public resolvers run, saw .de answers as forged and refused them. Because the delegation itself failed, even .de domains that don't use DNSSEC stopped resolving. Resolution was impaired for about three hours, and some large resolver operators temporarily turned off validation for .de. Normal operation came back overnight.

The report is candid about how it got through. The change was merged without tests for this case, and the test environment has only one HSM, so the multi-HSM path never ran. Three monitoring and validation tools did flag the bad signatures, but those alerts weren't handled properly. DENIC has tightened code review and plans more alerts and metrics, a faster way to restore a known-good zone, partial validation of the zone before it's published, a pause on further key rollovers until testing improves, an external review, and a look at its incident communication.

## Key lessons

- If production has three of something, test with more than one: single-instance test setups hide whole classes of bugs.
- Validate signed output before you publish it, not after.
- An alert nobody acts on is the same as no alert. Check that alerts reach someone who can respond.
- Have a fast, rehearsed way back to the last known-good state.

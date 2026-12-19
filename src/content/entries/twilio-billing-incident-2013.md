---
title: "Billing Incident Post-Mortem: Breakdown, Analysis and Root Cause"
seoTitle: Twilio billing incident
url: https://www.twilio.com/en-us/blog/company/communications/billing-incident-post-mortem-breakdown-analysis-and-root-cause-html
archiveUrl: https://web.archive.org/web/20261101130553/https://www.twilio.com/en-us/blog/company/communications/billing-incident-post-mortem-breakdown-analysis-and-root-cause-html
company: Twilio
publishedAt: 2013-07-23
addedAt: 2026-12-08
kind: postmortem
domains: [fintech, databases]
tags: [redis, replication, billing, configuration, fail-safe]
difficulty: intermediate
tldr: A Redis restart with the wrong config wiped Twilio's in-memory account balances, so auto-recharge charged customers' cards again and again without crediting them.
incident:
  date: 2013-07-18
  duration: about 44 hours until all accounts were restored
  severity: major
  rootCause: After a network blip overloaded the billing Redis master, engineers restarted it with the wrong config, so it came up empty and read-only and balances could no longer be updated.
  impact: About 1.4% of customers were charged repeatedly or had accounts suspended, and usage reports were delayed for everyone.
---

Twilio kept customers' live balances in Redis. A brief network problem disconnected every replica from the master at the same moment, and they all asked for a full copy of the data at once, which overloaded the master. On-call engineers took the load for a crash and restarted the master. It read the wrong configuration file, tried to recover from a file that didn't exist, and came up with no data, configured as a replica of itself and therefore read-only.

With balances showing zero, the billing system did what it was built to do: it recharged customers' cards. But the new balances could never be written, so cards were charged again and again. Twilio shut billing down, restored balances from a separate bookkeeping database, refunded customers and credited affected accounts.

## Key lessons

- Restarting a struggling database can turn a slowdown into data loss; prefer promoting a replica.
- Systems that move money need fail-safes that stop charging when they can't record the result.
- Keep an independent record of financial state you can reconcile against and restore from.
- Test the configuration a server will actually boot with, not just the one you think it has.

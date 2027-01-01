---
title: How we exposed customer account details on December 30
seoTitle: 37signals Basecamp and HEY data breach
url: https://37signals.com/notice/2026-12-30/post-mortem
company: 37signals
publishedAt: 2027-01-01
addedAt: 2027-01-01
kind: postmortem
domains: [security, ops-sre]
tags: [breach, secrets, secret-scanning, least-privilege, data-retention, open-source]
difficulty: intermediate
tldr: A billing key thought to work only in development was published in Fizzy's open-source code, and a year later someone used it to read 75,868 customer accounts.
incident:
  date: 2026-12-30
  duration: accounts read for 2 hours 12 minutes; key replaced 31 minutes later
  severity: critical
  rootCause: Fizzy used the same billing system key in development and production. It was written into the code as a development default, published when Fizzy went open source, and marked as safe in the secret scanner without anyone testing it.
  impact: Names, email addresses and plan details were read for 75,868 accounts, and for some also invoices, billing addresses and partial card details. No passwords, full card numbers or product content were read.
---

Each 37signals product has a key to a shared billing system. When the team created Fizzy's in June 2025, it saved the same key for development and production. In November the key was added to Fizzy's code as a default for programmers' own machines, and on 2 December 2025 that code was made public. A secret scanner had been introduced the week before, and someone did ask whether the key belonged there. Everyone believed it worked only in development, so the scanner was told to ignore it, in a change merged within two minutes and without review. Trying the key once against production would have shown the mistake.

Other choices made the leak far worse. The key worked from anywhere on the internet, and it opened the accounts of every product, not just Fizzy's. Old records had also been kept much longer than needed: 43,668 of the accounts read were already closed, and most of those had never paid.

On 30 December 2026 someone began reading accounts at 11:02 UTC. Monitoring noticed at 12:51 but alerted one person, who was asleep. The last account was read at 13:14, the on-call team was reached at 13:30, and the key was replaced at 13:45. Customers were told that evening. About 10,700 people couldn't be contacted, mostly because their only address was a closed HEY account. 37signals found no outside use of the key before that day, but its detailed logs go back only about a month, so it says it can't rule it out.

Keys to the billing system now work only from the company's own networks and only for their own product's accounts, and unusual use alerts the on-call teams. Fizzy won't start in production without its own key, and its scanner no longer accepts a note in the code telling it to skip one. Still to come when this was written were deleting old closed accounts, scanning every public repository for billing keys, and new keys that state which environment they belong to. 37signals is still updating its report.

## Key lessons

- Never share a key between development and production, and have the server reject keys made for the wrong environment.
- When a scanner flags a secret, test it or replace it; a belief that it's harmless isn't evidence.
- Assume a key will leak, and limit where it works from and what it can read.
- Send security alerts to an on-call rotation, not to one person.
- Delete records you no longer need, because they can only add to the damage in a breach.

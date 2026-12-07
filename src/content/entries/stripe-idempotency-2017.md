---
title: Designing robust and predictable APIs with idempotency
url: https://stripe.com/blog/idempotency
archiveUrl: https://web.archive.org/web/20261204020240/https://stripe.com/blog/idempotency
lastChecked: 2026-12-07
company: Stripe
publishedAt: 2017-02-22
addedAt: 2026-12-07
kind: practice
domains: [fintech, infra]
tags: [idempotency, api-design, retries, exponential-backoff, distributed-systems]
difficulty: intro
featured: true
tldr: Why every payment API needs idempotency keys, and how retries with exponential backoff and jitter keep failures from snowballing.
---

Networks fail in ambiguous ways: a request may have succeeded even though the client never heard back. For most APIs that's an annoyance; for a payment API, retrying blindly can charge someone twice.

Stripe explains its answer: clients send a unique `Idempotency-Key` header with each mutating request, and the server makes sure that repeating a request with the same key has the same effect as sending it once. The post then covers being a good client: retry with exponential backoff, and add random jitter so thousands of clients don't retry in lockstep and flatten a server that is trying to recover (the "thundering herd").

## Key lessons

- Any operation that moves money or creates something should be safe to retry.
- Idempotency keys turn "did it work?" uncertainty into a safe retry.
- Back off exponentially and add jitter; synchronised retries cause outages of their own.
- Short and clear: one of the best introductions to distributed-systems thinking for API designers.

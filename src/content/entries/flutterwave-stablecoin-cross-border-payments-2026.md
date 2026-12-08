---
title: Architecting cross-border payments for African businesses using stablecoins
url: https://dev.to/flutterwaveeng/architecting-cross-border-payments-for-african-businesses-using-stablecoins-159e
archiveUrl: https://web.archive.org/web/20260614172709/https://dev.to/flutterwaveeng/architecting-cross-border-payments-for-african-businesses-using-stablecoins-159e
company: Flutterwave
publishedAt: 2026-05-08
addedAt: 2026-12-07
kind: architecture
domains: [fintech]
tags: [payments, stablecoins, cross-border, reconciliation, africa]
difficulty: intro
tldr: Flutterwave's engineering team walks through a seven-step design for cross-border payments settled in stablecoins, and where it tends to break in production.
---

Sending money between African countries, or from Africa abroad, often takes three to five business days and costs $25–50 or more in wire fees. This post from Flutterwave's engineering team sets out an architecture that settles those payments in stablecoins (USDC or USDT) instead, taking minutes and costing very little.

The flow has seven steps. Compliance checks on the sender come first and must pass before any money moves, because blockchain transfers can't be reversed. Local currency is collected and tracked in an internal ledger, separate from settlement. The money is converted to a stablecoin, sent on-chain, converted back at the destination and paid out over local payment rails. Reconciliation matches each blockchain transaction to the internal record, with an audit trail of rates, fees and references.

The most useful part is the list of what fails in practice: not enough local currency at the exit point at month-end, exchange-rate quotes expiring (they're often valid for only 30–90 seconds), network congestion, compliance review backlogs, and webhooks drifting out of step with the ledger. It reads partly as a product guide rather than a postmortem, but it's a clear view of how African payment infrastructure is being designed.

## Key lessons

- Put compliance checks before any step that can't be undone.
- Keep collection and settlement separate, with your own ledger between them.
- Have a backup provider for each corridor; liquidity is the usual failure point.
- Make webhook handlers idempotent and reconcile regularly against what actually happened.

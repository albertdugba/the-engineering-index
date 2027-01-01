---
title: "Harness design for an AI incident investigation agent: Checking conclusions against evidence"
seoTitle: LY Corporation AI incident response agent harness design
url: https://techblog.lycorp.co.jp/en/20261230a
archiveUrl: https://web.archive.org/web/20270101224418/https://techblog.lycorp.co.jp/en/20261230a
company: LY Corporation
publishedAt: 2026-12-30
addedAt: 2026-12-30
kind: practice
domains: [security, ai, ops-sre]
tags: [dfir, incident-response, llm-agents, mcp, verification]
difficulty: deep-dive
tldr: LY Corporation built an AI harness for digital forensics that checks model citations against hash-chained audit logs, separates claims, and exposes order-dependent errors when merging findings from multiple models.
---

To triage potential security intrusions quickly without disrupting unaffected services, LY Corporation's Detection and Response Team developed Agentic-DART. The system connects language models to digital forensics tools via the Model Context Protocol under strict read-only constraints. The hash-chained audit log records tool calls, masked arguments, timestamps and response hashes; the responses themselves are stored separately. When an agent produces a finding, it must cite specific call identifiers so succeeding analysts can inspect the raw evidence without rerunning non-deterministic model queries.

During development, automated verification masked subtle failure modes. In one case, a citation validator reported zero discrepancies because the model placed file hashes in an uninspected summary field, silently skipping the validation check entirely. Another issue surfaced when merging findings from two independent models running across the same dataset: naive first-match deduplication caused input order to dictate whether an ambiguous action was marked as corroborated or disputed. This limitation remains in the current implementation. The authors propose deferring ambiguous matches to human review and recommend regression tests that vary the input order.

The authors emphasise separating forensic claims into distinct verifiable components: whether a command was typed, whether the resulting file transfer completed, and who executed it. In automated scoring across 15 cases, the combined results identified 110 of 124 evaluable ground-truth items, versus 91 for Opus 4.8 alone. A single case that Opus 4.8 declined accounted for 13 of the 19 additional items. Opus 4.7 alone identified 109 of 124 and matched the combined score of 44 out of 55 on the seven external cases. Across the 14 cases both models attempted, the two-model configuration used about 3.87 times as many input tokens as Opus 4.8 alone; the study does not establish an equivalent increase in cost or a reduction in review time. The value of a second opinion is in surfacing evidence and disagreements for analysts to assess, rather than a general guarantee of better detection.

## Key lessons

- Ensure automated validators assert the total count of inspected fields so unrecognised schemas fail loudly instead of passing by default.
- Deconstruct forensic assertions into separate claims for action, outcome, and actor, rather than evaluating them as a single sentence.
- Make merging algorithms for multi-model outputs order-independent and flag ambiguous candidate matches for human review.
- Enforce read-only tool access at both the software interface layer and the operating system level to prevent accidental tampering with forensic evidence.

---
title: "Harness design for an AI incident investigation agent: Checking conclusions against evidence"
seoTitle: LY Corporation AI incident response agent harness design
url: https://techblog.lycorp.co.jp/en/20261230a
company: LY Corporation
publishedAt: 2026-12-30
addedAt: 2026-12-30
kind: practice
domains: [security, ai, ops-sre]
tags: [dfir, incident-response, llm-agents, mcp, verification]
difficulty: deep-dive
tldr: LY Corporation built an AI harness for digital forensics that verifies model citations against hash-chained audit logs, decomposes claims, and resolves ordering bugs when merging findings from multiple models.
---

To triage potential security intrusions quickly without disrupting unaffected services, LY Corporation's Detection and Response Team developed Agentic-DART. The system connects language models to digital forensics tools via the Model Context Protocol under strict read-only constraints. Every tool invocation, parameter set, and response is recorded into a hash-chained audit log. When an agent produces a finding, it must cite specific call identifiers so succeeding analysts can inspect the raw evidence without rerunning non-deterministic model queries.

During development, automated verification masked subtle failure modes. In one case, a citation validator reported zero discrepancies because the model placed file hashes in an uninspected summary field, silently skipping the validation check entirely. Another issue surfaced when merging findings from two independent models running across the same dataset: naive first-match deduplication caused input order to dictate whether an ambiguous action was marked as corroborated or disputed. The team addressed this by requiring permutation tests in CI and forcing unresolved candidate matches to defer to human review.

The authors emphasise separating forensic claims into distinct verifiable components: whether a command was typed, whether the resulting file transfer completed, and who executed it. Comparing dual-model evaluations across 15 incident scenarios demonstrated that combining outputs caught more subtle attack indicators, but the harness must enforce provenance checks so an operator's remediation work is not conflated with malicious activity.

## Key lessons

- Ensure automated validators assert the total count of inspected fields so unrecognised schemas fail loudly instead of passing by default.
- Deconstruct forensic assertions into separate claims for action, outcome, and actor, rather than evaluating them as a single sentence.
- Make merging algorithms for multi-model outputs order-independent and flag ambiguous candidate matches for human review.
- Enforce read-only tool access at both the software interface layer and the operating system level to prevent accidental tampering with forensic evidence.

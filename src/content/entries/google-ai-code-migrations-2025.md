---
title: How is Google using AI for internal code migrations?
url: https://arxiv.org/abs/2501.06972
archiveUrl: https://web.archive.org/web/20261129183746/https://arxiv.org/abs/2501.06972
company: Google
publishedAt: 2025-01-12
addedAt: 2026-12-07
kind: migration
domains: [ai, infra, developer-experience]
tags: [llm, code-migrations, monorepo, gemini, code-review]
difficulty: deep-dive
tldr: Google's experience report on combining LLM edits with traditional code tooling for large migrations, where about 80% of the landed code in one migration was written by AI.
---

This is an experience report from Google engineers rather than a research study: what happened when they used LLMs for real migrations in Google's monorepo.

The workflow pairs traditional tools with a model. Code indexing and syntax-tree tools find the places that need changing. A Gemini model fine-tuned on Google's code writes the edits. Builds and unit tests check them, and a model-driven repair step fixes failures. Several candidate changes are generated per group of files and ranked by whether they pass and how closely they resemble known-good examples. People review the results and send them to code owners in small batches.

Case studies include moving 32-bit IDs to 64-bit in Google Ads, a codebase of over 500 million lines, where about 80% of the code in landed changes was written by AI and engineers estimated about half the total time was saved. A JUnit 3 to JUnit 4 migration changed more than 5,000 files in three months with most AI-generated code committed unchanged. Review capacity became the bottleneck, so the team deliberately slowed generation down to match it. The paper also covers moving from Joda-Time to java.time and cleaning up experiment flags.

## Key lessons

- An LLM alone isn't enough: pair it with precise tools for finding and checking changes.
- Small, well-defined prompts are easier to tune than one that tries to do everything.
- Human review is the bottleneck; pace generation to what reviewers can handle.
- Measure the whole migration end to end, not the share of lines a model wrote.

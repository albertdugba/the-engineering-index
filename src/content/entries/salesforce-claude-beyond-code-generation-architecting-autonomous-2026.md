---
title: "Claude Beyond Code Generation: Architecting Autonomous Engineering at Scale"
seoTitle: Salesforce EngOS Claude autonomous engineering
url: https://engineering.salesforce.com/claude-beyond-code-generation-architecting-autonomous-engineering-at-scale/
archiveUrl: https://web.archive.org/web/20270101224550/https://engineering.salesforce.com/claude-beyond-code-generation-architecting-autonomous-engineering-at-scale/
company: Salesforce
publishedAt: 2026-12-30
addedAt: 2026-12-30
kind: architecture
domains: [ai, developer-experience, infra]
tags: [claude, llm-orchestration, developer-tools, ci-cd, event-driven]
difficulty: intermediate
tldr: Salesforce built EngOS, an event-driven framework that uses work-item metadata and modular skills to orchestrate Claude for autonomous code generation across 3,000 developers.
---

Salesforce built an internal framework called Engineering OS (EngOS) to bring autonomous software development to 3,000 engineers across multiple cloud products. Rather than building a dedicated IDE or relying on unstructured chat prompts, the team designed a lightweight wrapper around Claude that standardises execution phases while accommodating repository-specific settings. By mapping common engineering activities such as bug fixes and feature development, the team consolidated 72 disparate workflows down to nine reusable execution paths orchestrating an internal catalogue of over 3,000 AI skills.

To ensure predictable behaviour, EngOS avoids letting the model infer intent or runtime context. Instead, Salesforce's internal issue tracker acts as a deterministic state machine, using structured ticket fields such as team, status, priority, and scheduled build to determine the active repository, skills, and target branch. An event-driven architecture coordinates roughly 30 engineering subsystems using minimal event payloads containing only a ticket identifier, record type, and status. Subsystems pull richer data through synchronous API calls, with asynchronous calls between subsystems explicitly prohibited to maintain clear boundaries.

Although the system achieved automated pull request creation for 56% of tasks, accelerating code generation exposed downstream infrastructure constraints. Continuous integration suites taking anywhere from four to 32 hours and constrained virtual workspace capacity prevent teams from validating and merging changes as fast as Claude can produce them.

## Key lessons

- Drive autonomous workflows using deterministic metadata from existing tracking systems rather than asking models to infer execution parameters.
- Consolidate fragmented team workflows into a small set of core execution patterns before scaling modular AI skills.
- Protect model context windows by loading repository-specific instructions lazily through modular skills.
- Increasing code generation speed shifts the primary engineering bottleneck downstream to CI test durations and workspace provisioning.

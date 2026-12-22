---
title: How We Built a Data Ecosystem for AI Agents | Figma Blog
seoTitle: Figma Data OS for AI agents
url: https://www.figma.com/blog/how-we-built-a-data-ecosystem-for-ai-agents/
archiveUrl: https://web.archive.org/web/20261221221538/https://www.figma.com/blog/how-we-built-a-data-ecosystem-for-ai-agents/
company: Figma
publishedAt: 2026-12-17
addedAt: 2026-12-21
kind: architecture
domains: [ai, data, developer-experience]
tags: [ai-agents, knowledge-management, actor-critic, prompt-engineering, data-visualization]
difficulty: intermediate
tldr: Figma built Data OS, a tiered repository system that manages business context, skills, and external pointers for internal AI agents using an actor-critic architecture.
---

Figma's data science team observed that AI agents frequently produced inconsistent queries and metric definitions without deep organisational context, such as daily active user cut-off time zones or deprecated tables. To solve this without ad-hoc prompting, the team built Data OS, a structured Git repository containing personal, team, and company-wide directories. An instructions file directs agents to search hierarchically from personal notes outwards. Users can capture context locally and promote durable findings to wider scopes through a governance pipeline that validates ownership, sensitivity, and duplication with agent checks and human approval.

To prevent data divergence from external sources such as Slack, Notion, and their existing semantic layer, Data OS uses a pointer registry with explicit IDs and access paths rather than storing duplicate copies of source materials. For complex tasks like data visualization across Figma Design, FigJam, and Slides, the team implemented an actor-critic skill design. They first established a critic skill trained on over 500 design examples, then ran an autonomous refinement loop that iterated on the actor skill until outputs met layout, composition, and accessibility guidelines.

The article notes that Figma deliberately reserves high-level analytical narrative and business judgment for human data scientists, using agents strictly for execution and visual artifact creation.

## Key lessons

- Establish tiered boundaries for agent memory so personal shortcuts do not pollute shared team knowledge.
- Reference canonical documents and semantic layers via tracked pointers rather than allowing agents to ingest duplicate static snapshots.
- Build and tune an objective critic skill before developing generative agent workflows to enable automated evaluation loops.
- Restrict agent output to raw observations and visual scaffolding while retaining final narrative interpretation with human analysts.

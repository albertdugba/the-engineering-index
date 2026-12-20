---
title: How We Built LangChain’s Paid Media Agent
seoTitle: How LangChain built an autonomous paid media agent
url: https://www.langchain.com/blog/paid-media-agent
archiveUrl: https://web.archive.org/web/20261208220547/https://www.langchain.com/blog/paid-media-agent
company: LangChain
publishedAt: 2026-09-14
addedAt: 2026-12-20
kind: architecture
domains: [ai, data]
tags: [llm-agents, langchain, sandboxing, context-management, subagents]
difficulty: intermediate
tldr: LangChain built a paid media agent using sandboxed environments, tiered context, and deterministic code for computations to manage cross-platform ad campaigns and reporting.
---

To manage paid ad campaigns across multiple channels without expanding their team, LangChain designed an autonomous paid media agent hosted in Slack. Initial attempts asked an LLM to read raw ad logs and compute metrics directly, consuming nearly four million input tokens per report and taking eighteen minutes. They restructured the design by moving computations into deterministic Python code and using the language model strictly for interpretation and strategic recommendations, which cut execution time to 85 seconds.

The runtime operates inside isolated microVM sandboxes preloaded with data tools like DuckDB and Pandas, along with an internal business wiki. Context is split into layers: a compact system prompt, reusable skills, company-specific wiki pages, live tool lookups, and deterministic code safeguards. Instead of passing hundreds of ad platform tools into the prompt, the agent searches a tool catalog on demand and inspects warehouse schemas to write bespoke queries when needed.

A unified parent agent delegates work to platform-specific subagents, each with its own isolated working directory to prevent state collisions. Campaign modifications are not executed autonomously; instead, the agent posts Slack approval cards, verifies user permissions against allowlists, and applies updates only after human sign-off. The article concludes by promoting LangChain's open-source repository and LangSmith Managed Agents.

## Key lessons

- Reserve language models for qualitative interpretation and delegate arithmetic, filtering, and hard safety rules to deterministic code.
- Avoid dumping complete tool definitions into system prompts; provide a search interface that lets agents discover and load schemas on demand.
- Subagent context windows alone do not guarantee safety; isolate their filesystem paths and completion flags to prevent jobs from clobbering one another.
- Enforce human approval and backend authorization checks before allowing agents to execute write operations on production systems.

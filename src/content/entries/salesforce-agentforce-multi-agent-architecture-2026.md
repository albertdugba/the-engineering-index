---
title: 'Multi-Agent AI Architecture: How Agentforce Balances Intelligence, Latency, and Security'
url: https://engineering.salesforce.com/multi-agent-ai-architecture-how-agentforce-balances-intelligence-latency-and-security/
archiveUrl: https://web.archive.org/web/20261219065511/https://engineering.salesforce.com/multi-agent-ai-architecture-how-agentforce-balances-intelligence-latency-and-security/
company: Salesforce
publishedAt: 2026-12-17
addedAt: 2026-12-19
kind: practice
domains: [ai, performance, security]
tags: [llm-agents, multi-agent, latency, mcp, agent-handoff, model-selection]
difficulty: intermediate
tldr: Splitting AI agents like microservices can double response times and multiply errors; Salesforce explains when a separate agent is worth it and how handoffs and small routing models cut the cost.
---

Salesforce's Agentforce team found that customers designing multi-agent systems fell into two traps. Some split work across many agents the way they would split microservices, and an operation that took 5–10 seconds took 10–20 because two agents ran one after the other. Others packed what looked like several agents into a single context window, which was the more common problem. Both were serious enough that Salesforce sent architects to work on site with customers for weeks.

The post argues that agents differ from services in two ways. Splitting an agent adds intelligence, a second context window that can reason independently, rather than just redistributing code. And because an agent can combine its tools in ways nobody planned, separate agents are also a way to draw tighter trust boundaries around sensitive tools. Against that come costs that microservices don't have: a model call takes hundreds of milliseconds to over ten seconds rather than a few milliseconds per hop, independently changing agents can compound each other's unpredictable behaviour, and coordinating through text is expensive. The team suggests asking four questions before adding an agent: does it need its own reasoning, can the user wait, does it need a separate trust boundary, and could it overlap with others' behaviour? Capabilities that don't need their own reasoning can be exposed as tools through an MCP server instead.

When separate agents are justified, how they interact matters. In supervision, one agent keeps calling another for the whole conversation; in a handoff, the first agent picks the right one and passes the conversation over, so the extra cost is paid once. A small, fast decision model can make that routing step cheap. More generally, the team recommends choosing a model per step by speed, cost, reasoning needed, instruction-following and tool-calling accuracy, rather than sending everything to the largest model. The advice is general, but the post is written around Salesforce's own products.

## Key lessons

- Add a separate agent only when it brings real independent reasoning or a needed trust boundary; otherwise expose the capability as a tool.
- Keep sequential model calls off the critical path; hand a conversation over once instead of routing every turn through a supervisor.
- Use small, fast models for narrow decisions such as routing, and save large models for steps that need them.
- Don't let team or department boundaries decide where agents are split.

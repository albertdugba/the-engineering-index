---
title: Using AI agents to test our bank's security
url: https://monzo.com/blog/using-ai-agents-to-test-our-banks-security
archiveUrl: https://web.archive.org/web/20261207230404/https://monzo.com/blog/using-ai-agents-to-test-our-banks-security
company: Monzo
publishedAt: 2026-12-07
addedAt: 2026-12-07
kind: practice
domains: [ai, security, fintech]
tags: [ai-agents, offensive-security, agent-harness, guardrails, penetration-testing]
difficulty: intermediate
featured: true
tldr: Monzo runs goal-driven AI agents that attack its own systems from fresh, throwaway hosts, with a separate safety system vetting every action before it runs.
---

Monzo ships to production thousands of times a week, far more often than people can test it by hand. So its security team built an in-house platform where AI agents run offensive-security tests continuously, catching regressions soon after they appear and leaving humans the work that needs judgement.

Each test starts on a new, short-lived host built from a prebuilt image and destroyed afterwards. Where that host sits defines the scenario: a staff laptop (a compromised employee), a server outside Monzo (an external attacker), or a container inside the infrastructure (an attacker who arrived through a poisoned third-party package). The agent gets a goal rather than a script, plus tools that depend on the scenario: running commands, searching internal code and docs, reading the vulnerability database, keeping memories, or asking a separate research agent. A single test can take thousands of actions. The harness isn't tied to one model provider, so different scenarios can use different frontier or open-weight models.

Teams write these tests next to their own code from a template that states the objective and the security properties that should hold, and the agent tries to break them. Tests run on a schedule, on proposed code changes, when a new vulnerability is disclosed (first to check exploitability, later to confirm the patch), and when a detection rule changes (to check it still fires).

The part most worth reading is the guardrails. A safety system that the agent can't modify checks every proposed action before it runs: first fixed rules plus time and token budgets, then AI reviewers that judge intent, risk and scope against the test's whole history, so a string of harmless steps can't add up to something dangerous. Each action is approved, rejected with a reason so the agent can try a safer route, or the test is stopped, and everything goes to an audit log. Tests inside the infrastructure run in production-like environments isolated from live systems and customer data. Monzo says the agents have already found vulnerabilities that were then fixed, though it gives no numbers.

## Key lessons

- Goal-based tests written in plain language adapt to what they find, which scripted tests can't. They add to unit tests, static analysis and fuzzing rather than replacing them.
- Once agents run long tests, a person can't review every action, so safety has to be its own system the agent can't change.
- Judge each action against the whole test history, not on its own: risk can build up from steps that each look harmless.
- Turn every bug found by hand into an agent test, so the same class of problem keeps being hunted.
- Starting point equals threat model: choosing where the agent begins is how you choose which attacker you're simulating.

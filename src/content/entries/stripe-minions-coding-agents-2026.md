---
title: "Minions: Stripe's one-shot, end-to-end coding agents"
url: https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents
archiveUrl: https://web.archive.org/web/20261207101018/https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents
company: Stripe
publishedAt: 2026-02-09
addedAt: 2026-12-07
kind: architecture
domains: [ai, infra, developer-experience]
tags: [ai-agents, coding-agents, developer-productivity, ci, mcp]
difficulty: intermediate
featured: true
tldr: How Stripe's unattended coding agents get from a Slack message to a reviewed pull request, producing over a thousand merged PRs a week.
---

Minions are Stripe's in-house coding agents, built to finish a task in one go with nobody watching. By the time of the post, more than a thousand pull requests merged at Stripe each week were written entirely by minions. People still review every one, but none contain human-written code.

Most runs start from a Slack message that tags the bot, with the thread and any linked pages as context. They can also start from a CLI, a web UI, internal docs and tickets; CI can hand flaky-test tickets straight to a minion. Each run gets a pre-warmed development machine that's ready in about ten seconds and cut off from production and the internet. Because the box is isolated, the agent doesn't need permission checks on every action. The agent loop is a fork of Block's open-source goose, with fixed steps (git, linters, tests) interleaved with the model's own loop. It ends by pushing a branch and opening a PR in Stripe's usual template.

Context comes from the same places engineers use. Rule files are mostly scoped to subdirectories. Code search goes through Sourcegraph. An internal MCP server, Toolshed, offers more than 400 tools, and each agent gets a curated subset. Linked pages are fetched before the run starts so the context is ready up front.

Feedback is pushed as early as possible. Linting on each push runs locally in under five seconds, then CI runs from Stripe's three million or so tests, with automatic fixes where they exist. Anything left goes back to the minion, but CI is capped at two rounds because returns fall off fast.

## Key lessons

- Good developer tooling for humans is good tooling for agents: devboxes, fast linting and code search did most of the work.
- An isolated sandbox is simpler and safer than asking permission for every action.
- Mix fixed steps with agent loops; don't make the model drive things a script can do reliably.
- Cap retry rounds. A partly right PR is still a useful starting point for an engineer.

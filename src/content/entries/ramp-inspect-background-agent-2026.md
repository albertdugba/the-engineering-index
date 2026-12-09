---
title: Why we built our own background agent
url: https://builders.ramp.com/post/why-we-built-our-background-agent
archiveUrl: https://web.archive.org/web/20261206073448/https://builders.ramp.com/post/why-we-built-our-background-agent
company: Ramp
publishedAt: 2026-01-12
addedAt: 2026-12-07
kind: architecture
domains: [ai, infra, fintech, developer-experience]
tags: [ai-agents, coding-agents, sandboxes, developer-productivity]
difficulty: deep-dive
tldr: Ramp's Inspect runs a coding agent inside a full, pre-warmed copy of its dev environment, so the agent can prove its change works, and writes about 30% of merged PRs.
---

Ramp built Inspect, an internal background coding agent, because it wanted one shaped around its own codebase and workflow. The idea is that the agent should verify its work the way a Ramp engineer would, with the same services and tools running, rather than only write code.

Each session runs in a sandboxed VM on Modal with the full stack (Vite, Postgres, Temporal). Images for each repo are rebuilt every 30 minutes with cloning and dependency installs already done, and restored from a snapshot when a session starts. Ramp even starts warming a sandbox as someone begins typing. The agent itself is the open-source OpenCode, picked for its server-first design and plugin system. One plugin blocks file edits until the repo has finished syncing, while still letting the agent read straight away. Session state lives in Cloudflare Durable Objects, one small database per session.

Sessions are multiplayer, with each prompt attributed to whoever wrote it. Follow-up prompts are queued rather than mixed in, and agents can start sub-sessions. People reach it from Slack (a fast model picks which repo a request is about), a web UI with a hosted editor, and a Chrome extension that reads the page structure instead of taking screenshots. PRs are opened with the requesting user's GitHub token, so nobody can approve their own agent's change. Ramp says Inspect writes about 30% of PRs merged to its main frontend and backend repos.

## Key lessons

- Give the agent the whole dev environment, so it can run and check its change rather than guess.
- Startup time is the user experience: pre-build images and warm sandboxes early.
- Keep human accountability: open PRs as the person who asked, so review rules still apply.
- Measure merged PRs per session, not sessions started.

---
title: "1,500+ PRs later: Spotify's journey with our background coding agent (Honk, part 1)"
url: https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1
archiveUrl: https://web.archive.org/web/20261121120341/https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1
company: Spotify
publishedAt: 2025-11-06
addedAt: 2026-12-07
kind: migration
domains: [ai, infra, developer-experience]
tags: [ai-agents, coding-agents, code-migrations, fleet-management, llm-as-judge]
difficulty: intermediate
tldr: Spotify swapped hand-written migration scripts for a coding agent driven by a prompt, kept its fleet tooling around it, and merged more than 1,500 AI-written PRs.
---

Spotify already automated about half of its pull requests through Fleet Management, a system that applies code changes across thousands of repositories and opens PRs for them. Simple changes like dependency bumps were easy; complex ones weren't. The Maven dependency updater alone had grown to more than 20,000 lines of transformation code to handle edge cases.

The team replaced the scripted transformation step with a coding agent given a plain-language prompt, and kept everything around it the same: choosing target repos, opening PRs, review and merge. Instead of adopting an off-the-shelf agent they built a small internal CLI. It hands the prompt to an agent, runs formatters and linters through a local MCP server, has a second model judge the resulting diff, and records logs and traces. Keeping that layer their own lets them swap agents and models.

Examples include converting Java value types to records, upgrades with breaking changes, a Backstage frontend migration and schema-checked config edits. Spotify reports 60–90% time saved compared with writing these changes by hand, with hundreds of developers using it. The agent was later exposed through MCP so people can start tasks from Slack or GitHub. Spotify is candid about what's unsolved: slow runs, unpredictable output, validation, sandboxing and cost. Later parts of the series cover context engineering, feedback loops and dataset migrations.

## Key lessons

- Put the agent inside a pipeline you already trust; the targeting, review and merge machinery matters as much as the model.
- Agents beat scripts where the long tail of edge cases would otherwise become thousands of lines of code.
- A thin wrapper of your own makes models and agents swappable as they improve.
- Check the diff automatically (linters plus a judge model) before a human ever sees it.

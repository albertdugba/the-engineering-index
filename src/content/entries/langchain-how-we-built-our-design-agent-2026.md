---
title: How We Built Our Design Agent
seoTitle: LangChain Content Studio design agent architecture
url: https://www.langchain.com/blog/design-agent
archiveUrl: https://web.archive.org/web/20261125010815/https://www.langchain.com/blog/design-agent
company: LangChain
publishedAt: 2026-10-27
addedAt: 2026-12-20
kind: architecture
domains: [ai, design, developer-experience]
tags: [agents, slack, video-rendering, llm, langsmith]
difficulty: intermediate
tldr: LangChain built an internal Slack design agent that writes code to generate brand graphics and videos using sandboxed Linux environments and asynchronous subagents.
---

To relieve a bottlenecked design team, LangChain built Content Studio, an internal design agent operating directly within Slack threads. Rather than generating flat raster images or relying on brittle prebuilt UI components, the agent builds every asset in code across dedicated Linux sandboxes. It coordinates motion through two engines: HyperFrames for web-based timelines and cutting, and a custom canvas engine called motion-studio for frame-by-frame rendering with sub-pixel blur and lighting effects. The agent also integrates with a headless desktop design canvas to enable human collaborators to point and leave spatial comments on storyboards instead of prompting.

The system architecture treats the primary Slack agent as a chief of staff rather than a serial worker. To keep long-running creative tasks from blocking user interaction, the main agent coordinates asynchronous subagents that own specific files and directories in the sandbox workspace. As humans reply in Slack with adjustments, new instructions are injected before the next model step. The agent continuously updates the thread with live status lines, spend tracking, and explicit approval checkpoints before rendering or publishing work.

LangChain initially over-engineered rigid template rules and hundreds of components to compensate for early model limitations, but removed them once stronger foundation models emerged. The team structured agent context into composable task-oriented skills, a shared company wiki, deterministic code gates for style checks, and a dual-tier memory system. The post highlights LangSmith Managed Agents and links to an open-source template for external deployment.

## Key lessons

- Avoid embedding fragile creative rules into agent prompts when newer models will eventually handle aesthetic variation naturally.
- Generate media assets entirely as code to make minor revisions fast and deterministic without full regeneration.
- Separate creative exploration from full production by enforcing strict review gates, such as storyboards and animatics, in pipeline logic rather than relying on prompts.
- Run long subagent tasks asynchronously so human collaborators can steer and review running jobs without being blocked by agent execution.

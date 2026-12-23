---
title: How we built Vercel Racing Club
seoTitle: Vercel Racing Club AI driver architecture
url: https://vercel.com/blog/how-we-built-vercel-racing-club
archiveUrl: https://web.archive.org/web/20261223174830/https://vercel.com/blog/how-we-built-vercel-racing-club
company: Vercel
publishedAt: 2026-12-23
addedAt: 2026-12-23
kind: architecture
domains: [ai, infra, frontend]
tags: [webassembly, webgpu, sandboxing, rust, durability]
difficulty: intermediate
tldr: Vercel built an in-browser racing game where eight AI models autonomously write, compile, test, and race Rust driver programs compiled to WebAssembly inside isolated sandboxes.
---

Vercel created Vercel Racing Club, an interactive browser game where users race against driver bots trained autonomously by eight leading AI models. Each model gets a scheduled, durable ten-minute training turn orchestrated by Vercel Workflow. During each turn, an in-sandbox agent edits Rust driver code, compiles it to WebAssembly, runs test races, inspects telemetry such as slip and lap times, and refines the code to improve performance.

The training and racing environments rely on strict sandboxing. The sandboxes run with disabled network access so models cannot reach external endpoints, steal credentials, or inspect rival code. An outside workflow relays file-based requests to external AI Gateway APIs and host-level race simulators. When an agent submits a candidate driver, the pipeline tests it across multiple tracks and runs reproducibility checks with identical seeds to guarantee deterministic decision-making before publishing.

For public competitions, head-to-head Duels and multi-car Grand Prix events run on the server in isolated sandboxes and broadcast telemetry chunks to viewers with an eleven-second buffer. When players race against an AI bot locally in their browser, the WebAssembly module runs in a dedicated web worker with compute limits and isolated physics threads, preventing untrusted AI-generated code from accessing the DOM, blocking the main thread, or hanging the browser.

## Key lessons

- Run untrusted or AI-generated code inside network-isolated sandboxes and route required API interactions through an external host relay.
- Enforce determinism by verifying that code produces identical outputs across runs with fixed random seeds before promoting it to production.
- Decouple simulation physics and rendering into separate threads or workers to prevent hardware performance drops from distorting state calculations.
- Embed compute limits and timeouts when running untrusted WebAssembly on client devices to prevent infinite execution loops.

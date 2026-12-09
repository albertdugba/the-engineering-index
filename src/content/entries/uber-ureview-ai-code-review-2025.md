---
title: "uReview: scalable, trustworthy GenAI for code review at Uber"
url: https://www.uber.com/blog/ureview/
archiveUrl: https://web.archive.org/web/20260321234629/https://www.uber.com/blog/ureview/
company: Uber
publishedAt: 2025-08-12
addedAt: 2026-12-07
kind: architecture
domains: [ai, infra, testing, developer-experience]
tags: [llm, code-review, prompt-chaining, evaluation, developer-productivity]
difficulty: intermediate
tldr: Uber's AI reviewer comments on over 90% of about 65,000 weekly code changes, and filters its own output hard so engineers find most comments worth acting on.
---

Uber built uReview, an AI reviewer that comments on code changes alongside human reviewers. It runs in CI on every change across Uber's six monorepos, taking a median of four minutes. It was built in-house partly because Uber uses Phabricator rather than GitHub, which most off-the-shelf tools assume.

The design is a chain of prompts rather than one big one. Several assistants generate comments, each for one kind of issue: general bugs and error handling, Uber's own best practices from a shared rules registry, and security. A second model then scores each comment's confidence, with thresholds tuned per assistant, language and category. Near-duplicate comments are merged, and whole categories that engineers historically found unhelpful are suppressed. Every comment collects "useful / not useful" feedback that feeds back into tuning.

The post is unusually concrete about evaluation. A curated benchmark of commits with known issues measures precision and recall. In production, a comment counts as addressed if rerunning the reviewer on the final commit no longer produces it (run five times to smooth out randomness). The best setup paired Claude Sonnet 4 as the writer with OpenAI's o4-mini-high as the grader. Engineers rate about 75% of comments useful, and about 65% get addressed, higher than the rate Uber measured for human review comments. Style and readability nits scored badly; real bugs and missing error handling scored well.

## Key lessons

- For an AI reviewer, precision matters more than volume: a noisy bot gets ignored.
- Grading, deduplication and category suppression mattered as much as the prompts.
- Build feedback and measurement into the product from day one.
- Leave syntax and style to linters; use the model for meaning ("use the time library here").
- A reviewer that only sees the diff can't judge design; it needs docs, schemas and flags for that.

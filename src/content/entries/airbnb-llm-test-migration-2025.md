---
title: Accelerating large-scale test migration with LLMs
url: https://airbnb.tech/infrastructure/accelerating-large-scale-test-migration-with-llms/
archiveUrl: https://web.archive.org/web/20261202061015/https://airbnb.tech/infrastructure/accelerating-large-scale-test-migration-with-llms/
company: Airbnb
publishedAt: 2025-04-01
addedAt: 2026-12-07
kind: migration
domains: [ai, frontend]
tags: [llm, code-migrations, testing, react, enzyme]
difficulty: intermediate
tldr: Airbnb moved about 3,500 React test files from Enzyme to React Testing Library in six weeks instead of an estimated year and a half, using an LLM pipeline with validation and retries at every step.
---

Airbnb had about 3,500 React component tests still written with Enzyme long after adopting React Testing Library for new code. They couldn't be converted mechanically, and deleting them would have cut coverage. Done by hand, the migration was estimated at a year and a half of engineering time.

After a 2023 hackathon showed promise, the team built a pipeline that treats each file as a small state machine: convert from Enzyme to RTL, fix Jest failures, run the linter's autofix, fix remaining lint errors, then fix TypeScript errors. Each step is an LLM call followed by a check, and a file only moves on when the check passes. Failed steps retry with a fresh prompt containing the latest file and its errors. Simple files usually passed within about ten tries; stubborn ones took 50 to 100.

Context mattered more than prompt wording. For hard files prompts grew to 40,000–100,000 tokens, pulling in the component source, sibling tests from the same folder, migration guidelines and examples. The first bulk run converted 75% of files in about four hours. Four days of "sample, tune, sweep" over the failures reached 97%, with each file carrying a status comment so the team could rerun just the files stuck on a given step. The last hundred or so files were finished by hand in about a week, starting from the pipeline's attempts.

## Key lessons

- Break the job into steps with a pass/fail check each; it makes progress measurable and retries cheap.
- Brute-force retries with error feedback beat endlessly polishing one prompt.
- Picking the right related files for context mattered more than how the prompt was worded.
- Know when to stop automating: the last 3% was faster by hand.

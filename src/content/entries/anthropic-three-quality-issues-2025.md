---
title: A postmortem of three recent issues
seoTitle: Claude response quality issues
url: https://www.anthropic.com/research/a-postmortem-of-three-recent-issues
linkStatus: ok
lastChecked: 2026-12-21
archiveUrl: https://web.archive.org/web/20261020141707/https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues
company: Anthropic
publishedAt: 2025-09-17
addedAt: 2026-12-07
kind: postmortem
domains: [ai, infra]
tags: [llm, model-serving, evals, tpu, compilers, load-balancing]
difficulty: deep-dive
tldr: Three unrelated infrastructure bugs (a routing error, a TPU misconfiguration and a compiler bug) quietly made Claude's answers worse for weeks, and the evals didn't catch them.
incident:
  date: 2025-08-05
  duration: about six weeks, with fixes rolled out through mid-September
  severity: major
  rootCause: A context-window routing error, a TPU misconfiguration that corrupted output tokens, and an XLA compiler miscompilation in approximate top-k sampling.
  impact: Intermittently worse responses on the API and cloud platforms; at the worst hour 16% of Sonnet 4 requests were misrouted, and about 30% of Claude Code users hit at least one bad response.
---

This is a rare postmortem about a quality problem rather than an outage. Through August and early September 2025, users reported that Claude seemed worse. Anthropic found three separate infrastructure bugs that overlapped in time, which made the symptoms confusing and hard to trace.

The first was a routing error. Some Sonnet 4 requests went to servers set up for the 1-million-token context window. It started small (0.8% of requests), then a routine load-balancing change made it much worse, and because routing was "sticky", affected users kept landing on the wrong servers. The second was a misconfiguration on TPU servers that occasionally produced stray tokens, such as characters from the wrong alphabet mid-sentence. The third, and the hardest, was a compiler bug: a change to how tokens are sampled exposed a miscompilation in the XLA compiler for TPUs, which sometimes dropped the most likely token. It only showed up with certain batch sizes and settings.

The post is open about why detection was slow. Benchmarks and evals didn't show the drop. Privacy controls (rightly) limit engineers' access to user conversations, so reproducing reports was hard. And with three bugs producing different symptoms on different platforms, reports looked like noise. Fixes include more sensitive evals that run continuously on production systems, and faster ways to debug from community feedback without loosening privacy.

## Key lessons

- Quality regressions in an AI product are incidents too, and can hide behind "the model feels worse" reports.
- Run quality evals against production, continuously, not only before a release.
- A small, routine change (here, load balancing) can turn a minor bug into a major one.
- Low-level numerical bugs need tests that compare outputs exactly, not just "looks reasonable".

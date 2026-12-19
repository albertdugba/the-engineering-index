---
title: Incident report on memory leak caused by Cloudflare parser bug
seoTitle: "Cloudbleed: Cloudflare memory leak"
url: https://blog.cloudflare.com/incident-report-on-memory-leak-caused-by-cloudflare-parser-bug/
archiveUrl: https://web.archive.org/web/20261119155733/https://blog.cloudflare.com/incident-report-on-memory-leak-caused-by-cloudflare-parser-bug/
company: Cloudflare
publishedAt: 2017-02-23
addedAt: 2026-12-08
kind: postmortem
domains: [security, networking]
tags: [memory-safety, html-parser, buffer-overrun, kill-switch, disclosure]
difficulty: deep-dive
tldr: An off-by-one pointer check in Cloudflare's old HTML parser made edge servers leak other customers' memory, including cookies and tokens, into web pages.
incident:
  date: 2017-02-18
  duration: leaking possible from September 2016, worst from 13 to 18 February 2017; stopped within hours of the report
  severity: critical
  rootCause: A generated Ragel parser checked for the end of its buffer with equality instead of greater-or-equal, so a malformed tag at the end of a page let it read past the buffer into neighbouring memory.
  impact: Roughly 1 in 3.3 million requests could leak memory into responses, exposing headers, cookies, POST bodies and tokens; some leaked pages had been cached by search engines.
---

Google Project Zero noticed corrupted pages coming from Cloudflare and reported them on a Friday evening. The leak came from Cloudflare's edge HTML parser, which a few features used to rewrite pages on the fly: email obfuscation, server-side excludes and automatic HTTPS rewrites. When a page ended with an unfinished tag, an error path in the generated parser code moved its pointer forward without checking properly, and it carried on reading whatever sat after the buffer in memory. That memory often held data from other customers' requests.

The bug had been in the old parser for years without causing harm. It only started leaking once Cloudflare began moving features to a new parser, which changed how buffers were handed over and made the faulty error path reachable. Cloudflare switched off email obfuscation with a global kill switch within an hour, but one of the affected features predated kill switches and took hours longer to disable. The team then worked with search engines to purge cached copies of leaked pages before going public.

## Key lessons

- Every feature that touches live traffic needs a kill switch, including the old ones.
- A latent bug can stay harmless for years and then come alive because of an unrelated change nearby.
- Memory-unsafe code that parses untrusted input deserves bounds checks on every access and continuous fuzzing.
- Cleaning up after a data leak includes other people's caches, not just your own systems.

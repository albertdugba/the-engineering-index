---
title: Cloudflare outage on November 18, 2025
seoTitle: Cloudflare Bot Management outage
url: https://blog.cloudflare.com/18-november-2025-outage/
archiveUrl: https://web.archive.org/web/20261207184208/https://blog.cloudflare.com/18-november-2025-outage/
company: Cloudflare
publishedAt: 2025-11-18
addedAt: 2026-12-07
kind: postmortem
domains: [networking, security, ops-sre, databases]
tags: [config-files, rust, panics, clickhouse, bot-management, kill-switches]
difficulty: intermediate
tldr: A database permissions change doubled the size of a bot-detection config file, which crashed Cloudflare's proxy everywhere it loaded. It was the company's worst outage since 2019.
incident:
  date: 2025-11-18
  duration: about 6 hours (core traffic mostly restored after 3)
  severity: critical
  rootCause: A ClickHouse permissions change made the query that builds the Bot Management feature file return duplicate rows, doubling the file past a hard limit in the proxy, where an unhandled error caused a panic.
  impact: Much of the internet behind Cloudflare returned 5xx errors for hours, including Access logins, Turnstile, Workers KV and Cloudflare's own dashboard.
---

On 18 November 2025 a large part of the web started showing Cloudflare error pages. Cloudflare's first guess was a huge DDoS attack. The real cause was a small database change made 15 minutes earlier.

Every five minutes, a query against a ClickHouse cluster rebuilds the "feature file" used by Cloudflare's bot detection and pushes it across the network. A permissions change made that query start returning duplicate rows from a second database, doubling the file. The proxy pre-allocates room for at most 200 features (it normally uses about 60), and the new file exceeded that. The code hit an unhandled error and panicked, so requests failed.

What made it confusing is that the cluster was being updated gradually, so each five-minute rebuild produced either a good or bad file, and the network kept recovering and failing again. That looked like an attack, not a bug. Once the file was identified, the team stopped generating new ones, pushed a known-good file at 14:30 UTC, and then spent hours restarting services that had got stuck. Cloudflare commits to treating its own generated config like untrusted user input, adding more global kill switches, and reviewing how every proxy module fails.

## Key lessons

- Validate internally generated config as strictly as user input; size limits should fail safely, not crash.
- An outage that comes and goes can look like an attack; check recent changes first.
- Global kill switches for individual features shorten recovery.
- Debugging and error-reporting systems can themselves eat resources during an incident.

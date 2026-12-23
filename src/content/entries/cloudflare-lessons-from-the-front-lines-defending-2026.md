---
title: "Lessons from the front lines: Defending against AI-powered cyber attacks"
seoTitle: "Cloudflare: Defending against AI-powered cyber attacks"
url: https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/
archiveUrl: https://web.archive.org/web/20261223115441/https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/
company: Cloudflare
publishedAt: 2026-12-22
addedAt: 2026-12-23
kind: practice
domains: [security, networking, cloud]
tags: [waf, rate-limiting, idor, reconnaissance, threat-intelligence]
difficulty: intermediate
tldr: Cloudflare examines how agentic offensive frameworks exploit non-production assets and iteratively weaponise API error codes, outlining defensive strategies against rapid AI-driven intrusions.
---

Threat actors are increasingly deploying agentic offensive frameworks that automate cyber attack lifecycles. Drawing on real-world intrusion observations from its incident response units, Cloudflare documents how attackers shift away from traditional exploits like SQL injection toward targeting business logic flaws, broken object level authorization (BOLA/IDOR), and staging or non-production infrastructure. Because non-production hosts, pull-request previews, and unproxied default platform URLs often share backends with production but lack strict edge defences, they serve as easy footholds for rapid data exfiltration.

The analysis demonstrates how automated agents iteratively use application responses and error codes as guides. Attackers rotate proxies, spoof browser fingerprints, and iteratively modify payload structures across status codes—advancing from HTTP 415 to 400 to 500 until an identity or documentation route yields access. In another instance, sequential ID enumeration combined with an unauthenticated legacy flow leaked thousands of documents within 24 hours, while a compromised read-only credential steadily exfiltrated 28 GB of data over 10 hours despite conventional rate limits.

To counter these attacks, the report recommends placing non-production assets behind identity-gated edge boundaries and enforcing active blocking rather than log-only WAF policies. Rate limiting must also transition from IP-centric models to identity-aware counters keyed on session cookies or authorisation headers to halt distributed scraping. The piece concludes by introducing Cloudflare's closed-beta Autonomous WAF and encouraging readers to engage their Solutions Engineering and threat response teams.

## Key lessons

- Treat non-production environments and preview URLs with the same edge controls and identity gates as production systems.
- Key rate limits to authentication tokens and session identifiers rather than client IP addresses to stop distributed credential abuse.
- Minimise detailed API error responses that reveal expected JSON schemas or parameter formats to prospective attackers.
- Run perimeter WAF rules in active blocking mode rather than log-only mode when automated threats adapt faster than human triage.
- Audit all domain assets and default cloud platform routes to prevent traffic from bypassing CDN inspection directly to origins.

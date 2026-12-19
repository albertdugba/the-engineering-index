---
title: Details of the Cloudflare outage on July 2, 2019
seoTitle: Cloudflare WAF regex outage
url: https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/
archiveUrl: https://web.archive.org/web/20261202070721/https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/
lastChecked: 2026-12-07
company: Cloudflare
publishedAt: 2019-07-12
addedAt: 2026-12-07
kind: postmortem
domains: [networking, security, infra]
tags: [regex, waf, cpu-exhaustion, global-deploy, config-change]
difficulty: deep-dive
tldr: One WAF rule with a badly backtracking regular expression maxed out CPU on every Cloudflare server worldwide at once.
incident:
  date: 2019-07-02
  duration: 27 minutes
  severity: critical
  rootCause: A new WAF rule contained a regex with catastrophic backtracking, deployed globally in one step.
  impact: Cloudflare's proxy, CDN and WAF were down globally, returning 502 errors for sites behind it.
---

Cloudflare pushed a new managed rule to its Web Application Firewall. The rule's regular expression could backtrack enormously on certain inputs, and because WAF rules were deployed to every server at once for speed, CPU on HTTP-serving machines everywhere hit 100% within moments.

The write-up goes well beyond "a regex went bad". It walks through why the rule shipped globally without a staged rollout, why the global kill switch was slow to use (engineers had trouble reaching internal tools that depended on the network that was down), and a long, readable explanation of how regex engines backtrack, with the fix of moving to engines with guaranteed linear run time.

## Key lessons

- Anything that can be deployed globally in seconds can also break everything globally in seconds. Stage even "config" changes.
- Put limits on CPU use by user-defined or rule-defined code paths.
- Make sure your emergency tools don't depend on the systems they're meant to rescue.
- Prefer regex engines that can't backtrack catastrophically for untrusted input.

---
title: February 28th DDoS Incident Report
seoTitle: GitHub 1.35 Tbps memcached DDoS
url: https://blog.github.com/news-insights/company-news/ddos-incident-report/
linkStatus: ok
lastChecked: 2026-12-21
archiveUrl: https://web.archive.org/web/20261109135041/https://github.blog/news-insights/company-news/ddos-incident-report/
company: GitHub
publishedAt: 2018-03-01
addedAt: 2026-12-08
kind: postmortem
domains: [security, networking]
tags: [ddos, memcached, amplification, bgp, mitigation]
difficulty: intro
tldr: A 1.35 Tbps attack built from exposed memcached servers knocked GitHub offline for about ten minutes, until traffic was rerouted through a DDoS protection provider.
incident:
  date: 2018-02-28
  duration: about 9 minutes
  severity: major
  rootCause: Attackers spoofed GitHub's address in requests to internet-exposed memcached servers, whose much larger UDP replies flooded GitHub's transit links.
  impact: GitHub.com was unavailable for five minutes and intermittently unavailable for four more; no data was put at risk.
---

At the time, this was the largest DDoS attack ever publicly reported. Attackers didn't need a big botnet: they sent small requests to memcached servers that had been left open to the internet with UDP enabled, forging GitHub's address as the sender. Each server replied with far more data than it received, and all of it landed on GitHub, peaking at 1.35 terabits per second from tens of thousands of sources.

GitHub's monitoring spotted the strange traffic pattern straight away. Engineers used a chat command to withdraw GitHub's routes from its normal transit providers and announce them only through Akamai's DDoS protection network, which absorbed the flood and filtered it. GitHub was fully back within ten minutes, and a second, smaller spike came later that day.

## Key lessons

- Amplification attacks turn other people's misconfigured servers into weapons; protocols like UDP memcached should never face the internet.
- Have a DDoS provider and the routing changes to use it ready before you need them.
- Recovery depended on a person running a command; automating that step is the obvious next improvement.
- Watching the ratio of inbound to outbound traffic is a cheap and fast way to detect volumetric attacks.

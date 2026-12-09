---
title: How we built Pingora, the proxy that connects Cloudflare to the Internet
url: https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/
archiveUrl: https://web.archive.org/web/20261118014936/https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/
lastChecked: 2026-12-07
company: Cloudflare
publishedAt: 2022-09-14
addedAt: 2026-12-07
kind: architecture
domains: [networking, infra, performance, languages]
tags: [rust, nginx, proxy, connection-reuse, performance]
difficulty: intermediate
tldr: Cloudflare replaced NGINX with Pingora, an in-house Rust proxy serving over a trillion requests a day on a third of the CPU and memory.
---

Cloudflare had built on NGINX for years but kept running into limits of its architecture. The biggest was connection reuse: NGINX's worker processes each hold their own pool of connections to origin servers, so a request landing on one worker can't reuse a connection opened by another, which costs time and resources.

Pingora is a multi-threaded proxy written in Rust that shares connections across threads. The post explains why Cloudflare chose to build rather than buy or fork, why Rust (performance with memory safety), and the results: much better connection reuse, faster time-to-first-byte, and a large drop in CPU and memory use.

## Key lessons

- Know which architectural limits of your tools you're paying for every day; sometimes they justify a rebuild.
- Connection reuse is an easily overlooked lever for latency and cost.
- Memory-safe languages can now be chosen without giving up performance at the edge.
- Building your own infrastructure is a big commitment; the post's build-vs-buy reasoning is worth copying.

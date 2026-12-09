---
title: "Deconstructing the monolith: designing software that maximizes developer productivity"
url: https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity
archiveUrl: https://web.archive.org/web/20261116122429/https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity
company: Shopify
publishedAt: 2019-02-21
addedAt: 2026-12-07
kind: architecture
domains: [commerce, infra, developer-experience]
tags: [modular-monolith, rails, microservices, code-boundaries]
difficulty: intro
tldr: Instead of breaking its huge Rails app into microservices, Shopify kept one app and split it into components with enforced boundaries, a "modular monolith".
---

By 2016 Shopify's Rails codebase had been built by over a thousand developers over a decade, with no real boundaries between areas like billing, shipping and checkout. Changes broke things in unexpected places, CI was slow, and new engineers struggled to find their way around.

Shopify considered microservices and decided against them: the costs in deployment, network latency and refactoring were too high for the problems it actually had. It chose a modular monolith instead, still one app and one deploy, but organised into components with clear public interfaces.

First, it moved about 6,000 Ruby classes out of Rails' default folders (models, views, controllers) into folders by business area, in one large automated change. Then it went after dependencies between components. An internal tool called Wedge traced calls during CI and scored how isolated each component was, so progress could be tracked. The payoff: once tax code was isolated, the tax engine could be swapped out.

## Key lessons

- Microservices aren't the default answer; a monolith with enforced boundaries can solve the same problems more cheaply.
- Survey developers and measure coupling before choosing what to fix.
- Large mechanical moves are best done in one automated change.
- Boundaries only last if tooling checks them.

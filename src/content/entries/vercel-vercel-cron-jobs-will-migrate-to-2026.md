---
title: Vercel Cron Jobs will migrate to Schedules
seoTitle: Vercel Cron Jobs migration to Schedules
url: https://vercel.com/changelog/vercel-cron-jobs-will-migrate-to-schedules
archiveUrl: https://web.archive.org/web/20261219071310/https://vercel.com/changelog/vercel-cron-jobs-will-migrate-to-schedules
company: Vercel
publishedAt: 2026-12-17
addedAt: 2026-12-21
kind: migration
domains: [cloud, developer-experience, infra]
tags: [vercel, cron, scheduling, serverless, workflow-automation]
difficulty: intro
tldr: Vercel is replacing Cron Jobs with Schedules, introducing timezone configuration, environment testing, manual execution, and programmatic API management.
---

Vercel announced the deprecation of Cron Jobs in favour of Schedules, a revamped task scheduling system. The new feature adds capabilities previously missing from Cron Jobs, including timezone support, test execution in preview environments, individual execution histories, manual on-demand triggers, and the ability to pause tasks without redeploying code. Schedules can also be provisioned dynamically using an API, SDK, or CLI tool.

Existing Cron Jobs will be automatically converted to Schedules after 30 June 2027 once the feature reaches general availability. Teams can opt into the public beta earlier by updating vercel.json configurations from the crons array to the schedules map. Because Schedules defaults to POST requests rather than GET requests, existing endpoint handlers require an explicit requestMethod setting to preserve backward compatibility.

The platform is also introducing plan-based quotas and pricing. Hobby tiers receive 5,000 runs and 500 schedule creations monthly per team, while Pro and Enterprise tiers transition to usage-based pricing per million runs and creations. Exceeding limits on the hobby tier results in skipped executions until the next billing cycle.

## Key lessons

- Ensure automated migration paths preserve backward compatibility by maintaining legacy configuration schemas until full deprecation.
- Defaulting to safer HTTP verbs such as POST in newer API versions requires clear opt-in properties for teams reliant on legacy GET handlers.
- Provide preview and non-production testing hooks for scheduled jobs so teams can validate tasks before deploying to production.
- Decouple job execution and pause controls from deployment cycles to allow rapid operational intervention during failures.

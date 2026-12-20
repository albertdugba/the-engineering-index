---
title: "From an estimated 16 days to under 2 hours: How Elements Connect made migrations smoother for its largest customers"
url: https://www.atlassian.com/blog/development/elements-connect-app-smooth-enterprise-migrations
archiveUrl: https://web.archive.org/web/20261219190211/https://www.atlassian.com/blog/development/elements-connect-app-smooth-enterprise-migrations
company: Atlassian
publishedAt: 2026-12-18
addedAt: 2026-12-19
kind: migration
domains: [cloud, data, performance]
tags: [jira, cloud-migration, custom-fields, rate-limiting, batch-processing]
difficulty: intermediate
tldr: Elevatic offloaded 94.8 million custom-field values to Atlassian's native migration engine, cutting Jira Cloud migration time from an estimated 16 days to under two hours.
---

Elevatic's Jira app, Elements Connect, links external data sources such as SQL databases, identity providers, and CRMs to custom fields. When enterprise customers migrate from Jira Data Center to Jira Cloud, they typically operate within a strict two- to three-day weekend maintenance window. The original migration approach required customers to transfer core Jira data first, after which the app pushed custom-field values over the Jira REST API in batches of roughly 900 values. For large enterprise datasets containing tens of millions of records, API rate limits and execution timeouts pushed estimated transfer times up to 16 days.

To resolve this bottleneck, Elevatic adopted Atlassian's Simplified App Migration (SAM) capability. Instead of maintaining a separate API write pipeline, the app declares Data Center to Cloud field mappings within its Forge manifest. The Jira Cloud Migration Assistant (JCMA) then exports, transforms, and imports supported custom-field values directly as part of the core Jira migration flow, running single- and multi-value field migrations before the app-specific cutover step begins.

Moving field data into the host platform's migration flow removed the need for separate write scripts, error retries, and weekend troubleshooting. In a full validation run involving roughly 94.8 million custom-field values, the remaining app migration finished in under two hours. The authors note that SAM capabilities depend on data type, and some non-field datasets may still require partners to handle cloud-side processing manually.

## Key lessons

- Public REST APIs designed for standard interactions rarely provide enough throughput for high-volume enterprise migrations.
- Tying app data migration directly into the host platform's bulk transfer engine eliminates external network latency and rate-limiting bottlenecks.
- Separating migration flows by data type lets teams optimise high-volume bottlenecks without having to rewrite an entire migration framework.
- Large-scale migration pathways must be benchmarked with production-grade data volumes well ahead of scheduled cutovers.

---
title: "Connected Logs: find the root cause faster, with your agents"
url: https://supabase.com/blog/connected-logs-find-the-root-cause-faster
archiveUrl: https://web.archive.org/web/20261211212059/https://supabase.com/blog/connected-logs-find-the-root-cause-faster
company: Supabase
publishedAt: 2026-12-10
addedAt: 2026-12-19
kind: architecture
domains: [observability, ai, developer-experience]
tags: [logging, distributed-tracing, mcp, telemetry, debugging]
difficulty: intermediate
tldr: Supabase added unified correlation IDs across its services, allowing developers and AI agents to trace requests, users, and sessions across the dashboard, CLI, and MCP.
---

Debugging issues across multiple backend components previously required users to write custom SQL queries to join disparate log sources, demanding an internal understanding of the Supabase logging infrastructure. To simplify this, Supabase added four consistent identifiers to logs across all services: a request ID assigned by the API gateway, an auth user ID and session ID from JWTs, and an optional client-side trace ID.

These unified identifiers feed into several tooling interfaces. The Supabase dashboard now provides timeline views to inspect all service logs for a given request in chronological order, alongside user-specific history. The Supabase CLI v3 introduces dedicated log commands and SQL filtering by ID, while an MCP server integration and agent skills allow automated coding assistants to locate and analyse related logs autonomously.

The article notes that log pricing will move to usage-based billing starting in 2027, and concludes with installation steps for the CLI and MCP plugins.

## Key lessons

- Tag log entries at the edge with consistent request, user, and session IDs so disparate service streams can be correlated without joining schemas.
- Expose identical querying interfaces and metadata structures across web dashboards, CLI tools, and agent protocols like MCP.
- Support standard trace ID injection from client applications to preserve end-to-end context across external telemetry pipelines.
- Design observability layers so consumers do not need to understand the internal architecture of the logging storage engine to debug errors.

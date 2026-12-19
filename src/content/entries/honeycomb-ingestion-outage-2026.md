---
title: 'Incident Report: Ingestion Outage'
seoTitle: Honeycomb ingestion outage
url: https://www.honeycomb.io/blog/incident-report-ingestion-outage
archiveUrl: https://web.archive.org/web/20261215025512/https://www.honeycomb.io/blog/incident-report-ingestion-outage
company: Honeycomb
publishedAt: 2026-12-07
addedAt: 2026-12-19
kind: postmortem
domains: [observability, ops-sre, performance, infra]
tags: [kafka, go, lock-contention, autoscaling, metastable-failure, load-shedding]
difficulty: deep-dive
tldr: Weeks of CPU optimisations quietly let each ingest pod take more traffic before scaling out, until a Kafka client bug tipped a contended lock into a spiral that only a full traffic cut-off could stop.
incident:
  date: 2026-11-25
  duration: 52 minutes (42 degraded, then 10 fully down)
  severity: critical
  rootCause: CPU optimisations made each ingest pod handle about 55% more in-flight traffic without changing the CPU-based autoscaling target, exposing a Go read-write lock that degrades badly under contention; a new Kafka client hitting a broker bug that hung connections added enough pressure to push the cluster into a metastable failure.
  impact: Honeycomb's US ingest rejected 40–50% and later more than half of incoming events, then accepted nothing for 10 minutes. Data from customers without retries was lost; querying, the UI and the EU region were unaffected.
---

Through November Honeycomb's team made its ingest service much more efficient ahead of Black Friday: better worker dispatch, larger buffers, moving some sampling earlier, and finally switching Kafka client library from Sarama to franz-go, which benchmarks showed could halve write latency and memory. Together the changes shrank the fleet needed by 36%. The library switch went through six environments over a fortnight, including killing Kafka brokers outright, with nothing but good results. Hours after it reached US production a short alert fired in an internal environment and recovered by itself. The on-call engineer, who had worked on the change, investigated for over an hour and judged reverting at night riskier than leaving it. Next morning a similar blip recurred, and at 14:32 UTC ingest memory ballooned and stayed high.

Load shedding kicked in but couldn't keep up. Pods crashed, the rest took their traffic, clients retried, and new pods died before they could join. Responders tripled capacity and reverted the flag, but the system had become metastable: with only a fraction of hosts up, each gets so much traffic that it falls over before help arrives. The only way out was to stop all ingest at the load balancer for ten minutes, let every pod become healthy, and let traffic back in at once. That cut-off itself caused backpressure problems in some customers' pipelines.

The investigation found the library was a trigger, not the cause. franz-go could send null placeholder records in a rare race, and newer Kafka versions respond by hanging the connection instead of returning an error, a deviation from the protocol now reported upstream. But lock spikes had appeared for weeks before, without the new library. A central Go sync.RWMutex used to choose each trace's Kafka partition gets slower to hand over as contention grows, garbage collection inside the locked section and lock profiling made it worse, and the spikes followed customers' half-hourly bursts. Because the service scaled on CPU and the optimisations cut CPU per request, each pod quietly carried far more requests before scaling out, and the old, slower code had been hiding the lock's limits. The report also examines trust: the engineer who had tested the change thoroughly needed more evidence to revert it than the incident commander, who simply rolled back the most recent change. Fixes include running colder, moving allocations out of the lock, a lock that degrades gently, less lock profiling, alerts on traffic per pod, better Retry-After responses, and an audit of every lock in the system.

## Key lessons

- When you make a service cheaper per request, revisit its autoscaling target, or each instance silently takes more load before help arrives.
- Optimising away one bottleneck can expose a worse one behind it; look for components whose performance degrades superlinearly with contention.
- Systems are often most stressed at the start of a scale-out, not at peak, so test that moment specifically.
- Prepare a way to recover from metastable failure that is gentler than cutting all traffic.
- Thorough testing can make people slower to revert; agree rollback criteria before a risky rollout.

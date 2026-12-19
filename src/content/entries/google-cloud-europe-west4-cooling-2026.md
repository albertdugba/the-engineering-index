---
title: 'Incident affecting Bare Metal Solution, Google Cloud NetApp Volumes, VMware Engine'
seoTitle: Google Cloud europe-west4 power outage
url: https://status.cloud.google.com/incidents/3BvH3LVGcupoYqV6F4Nw
archiveUrl: https://web.archive.org/web/20261121040712/https://status.cloud.google.com/incidents/3BvH3LVGcupoYqV6F4Nw
company: Google
publishedAt: 2026-07-25
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, infra, ops-sre]
tags: [gcp, datacenter, power, cooling, ups, redundancy]
difficulty: intermediate
tldr: 'A brief utility voltage dip in the Netherlands knocked out power and cooling in a Google Cloud data hall that hosts VMware Engine, Bare Metal and NetApp Volumes. It reached 44°C and customers were down for up to 15 hours.'
incident:
  date: 2026-07-15
  duration: about 15 hours
  severity: critical
  rootCause: 'A utility voltage transient tripped both feeds. One side''s rotary UPS failed to take the load, a row lost power, and the chiller controller went offline so chilled-water pumps stopped. With backup cooling down for construction, the hall overheated and machines shut down.'
  impact: 'In europe-west4-a, VMware Engine (24 private clouds, 20 customers), Bare Metal Solution (9 customers) and NetApp Volumes lost connectivity or became inaccessible for between about 8.5 and 13 hours.'
---
On the evening of 15 July (Pacific time) a voltage transient on the utility supply tripped the breakers on both power feeds to a Google Cloud data hall in europe-west4-a, in the Netherlands. The rotary UPS (DRUPS) on side B picked up its load; the one on side A didn't. One row failed to move to feed B and lost power when an overload breaker tripped.

The worse problem was cooling. The chiller controller lost power, and the chilled-water pumps didn't restart. The redundant cooling source was out of service for construction work, so nothing took over. The hall heated to 44°C and machines were shut down to protect them. This hall serves products that run on dedicated hardware: Google Cloud VMware Engine, Bare Metal Solution and NetApp Volumes. Customers lost connectivity to their private clouds and servers, and NetApp volumes became inaccessible.

Engineers switched the pumps to manual, put a portable UPS on the chiller controllers, restored utility power, reset the breakers and brought hosts back one by one. The whole incident window was 14 h 55 m, and per product between about 8.5 and 13 hours. Follow-ups include investigating the DRUPS failure and the row overload, reviewing chiller pump redundancy, better facility alerting, faster thermal shutdown for VMware Engine, and NetApp recovery runbooks and monthly drills.

## Key lessons

- Redundancy that's offline for construction or maintenance isn't redundancy. Track it, and treat that time as higher risk.
- Cooling controls need backup power just as much as servers do.
- A protection mechanism that fails on one side is why you have two. Test both sides under real load.
- Dedicated-hardware products can't simply fail over like VMs, so they need their own recovery drills.

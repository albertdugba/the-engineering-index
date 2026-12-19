---
title: 'Multiple services were experiencing issues in the europe-west2 region'
seoTitle: Google Cloud europe-west2 power outage
url: https://status.cloud.google.com/incidents/Xs2XTHzAVC9YnafnPyzj
archiveUrl: https://web.archive.org/web/20261120150702/https://status.cloud.google.com/incidents/Xs2XTHzAVC9YnafnPyzj
company: Google
publishedAt: 2026-10-27
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, infra, ops-sre]
tags: [gcp, datacenter, power, generators, failover, zones]
difficulty: intermediate
tldr: 'With one London power feed down for maintenance, a cable fault cut the other. A mis-wired controller kept the generators off, the UPS ran out, and a whole europe-west2 zone went dark for about five and a half hours.'
incident:
  date: 2026-10-20
  duration: about 6 hours
  severity: critical
  rootCause: 'A cable fault cut utility feed A while feed B''s breaker was open for maintenance. The generator controller''s undervoltage sensing was wired upstream of that open breaker, so it saw live voltage and never started the generators; the UPS batteries ran out after about five minutes.'
  impact: 'Zonal resources in europe-west2-b (VMs, disks, zonal GKE clusters, non-HA Cloud SQL) were down for about 5.5 hours. The other zones saw elevated errors as load failed over, and GKE, BigQuery, Apigee X and Looker were disrupted region-wide.'
---
Google's europe-west2-b zone in London normally runs on two utility feeds. On 20 October feed B's breaker was open for maintenance, leaving the site on feed A alone, and at 06:00 UTC an underground cable fault cut feed A. The generators should have started, but the controller (a PLC) that senses undervoltage was wired upstream of feed B's open breaker. It saw live voltage there, decided a healthy supply existed, and left the generators off. The UPS batteries lasted about five minutes, and then the zone lost power.

Everything zonal in europe-west2-b went down: VMs, zonal disks, zonal GKE clusters, non-HA Cloud SQL, AlloyDB basic primaries. The other two zones should have absorbed the load. Instead they saw elevated 500 and 503 errors, from failover surges, cross-zone control-plane timeouts and a Regional Persistent Disk failure-detection sequence nobody had anticipated. Apigee X had two of its three replicas in the dead zone. Standby power was restored 50 minutes in. After that came storage recovery and careful readmission of traffic, and over 99% of VMs were healthy by 12:08 UTC, about six hours after the fault.

The PLC has been reconfigured, and procedures and a maintenance freeze followed within days. Google also plans a review of the PLC code, the repair of feed A, automated alert-to-customer communication, and platform testing for facility-level failures.

## Key lessons

- Maintenance that removes redundancy turns the next fault into an outage. Treat that window as high risk.
- Test the path that starts the backup, under the exact configuration you'll be in when you need it.
- Losing a zone loads the others: zone failover must be tested at real scale, control planes included.
- Spread replicas across zones on purpose. Two out of three in one zone is one zone away from losing quorum.

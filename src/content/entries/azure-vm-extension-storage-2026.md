---
title: 'Post Incident Review: Virtual Machines, managed identities and dependent services, service management issues in multiple regions'
seoTitle: Azure VM and managed identity outage
url: https://azure.status.microsoft/en-us/status/history/?trackingId=FNJ8-VQZ
archiveUrl: https://web.archive.org/web/20261121040644/https://azure.status.microsoft/en-us/status/history/?trackingid=FNJ8-VQZ
company: Microsoft
publishedAt: 2026-02-03
addedAt: 2026-12-09
kind: postmortem
domains: [cloud, infra, ops-sre]
tags: [azure, policy, storage, retries, safe-deployment, managed-identity]
difficulty: intermediate
tldr: 'A policy to switch off anonymous access on Microsoft-managed storage hit the accounts that serve VM extensions, so VM, AKS and GitHub Actions deployments failed across regions. Retries then overloaded Managed Identity.'
incident:
  date: 2026-02-02
  duration: about 6.5 hours, plus about 6 hours of Managed Identity impact
  severity: critical
  rootCause: 'A data-sync bug in the targeting logic of a security remediation policy turned off anonymous reads on the storage accounts that host VM extension packages. A health-assessment defect let it spread across regions faster than intended.'
  impact: 'VM and scale-set deployments, AKS node provisioning, Azure DevOps and GitHub Actions runners failed in many regions. When access returned, a flood of retries overloaded Managed Identity in East US and West US.'
---
Microsoft was rolling out a policy to switch off anonymous access on storage accounts it manages, a sensible security clean-up. A data-synchronisation problem in the policy's targeting logic swept in the storage accounts that serve VM extension packages, which VMs read anonymously while they're being set up. From 18:03 UTC on 2 February, creating or scaling VMs started failing, and with it AKS node provisioning, Azure DevOps pipelines, GitHub Actions runners and anything else that builds VMs.

The rollout was supposed to go region by region, but a defect in its health assessment let it move on faster than intended, so it reached many regions before anyone stopped it. Monitoring saw control-plane failures rising at 18:29, but they only crossed alert thresholds at 19:55. The workflow was disabled at 21:18 and storage access was restored region by region, which ended the main impact around 00:30.

Then came the second wave. All the blocked work retried at once and overloaded the Managed Identity service in East US, and its retries spilled over into West US. Engineers scaled it out, shed traffic and slowly ramped back up, and the backlog cleared at 06:05 on 3 February. Microsoft's planned repairs cover fixing the sync bug, throttling, rollback automation, spare capacity, safer deployment orchestration, retry behaviour and regional isolation.

## Key lessons

- A security clean-up is a production change. Roll it out with the same staging and health gates as code.
- Know which resources rely on the access you're removing before you remove it.
- A staged rollout only protects you if its health checks actually stop it.
- Recovery can cause the next outage: plan for the retry flood when a blocked dependency comes back.

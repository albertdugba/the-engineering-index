---
title: A Friday email incident
seoTitle: HEY emails marked as spam
url: https://dev.37signals.com/a-friday-email-incident/
archiveUrl: https://web.archive.org/web/20270101150740/https://dev.37signals.com/a-friday-email-incident/
company: 37signals
publishedAt: 2023-05-29
addedAt: 2027-01-01
kind: postmortem
domains: [networking, ops-sre, infra]
tags: [email, spf, dkim, postfix, cloud-exit, load-balancer]
difficulty: intermediate
tldr: Moving HEY's inbound mail servers out of the cloud made its own emails arrive from a private address, so they failed a sender check and landed in spam.
incident:
  date: 2023-05-19
  duration: mitigated the same night; affected emails restored the next morning
  severity: major
  rootCause: After inbound mail servers moved on-premises, mail between HEY users stayed inside the datacenter and appeared to come from the load balancer's private address, which isn't in HEY's SPF record, so the sender check failed.
  impact: 2,319 emails across 2,002 accounts were wrongly marked as spam, almost 900 of them notices from the app itself, such as new sign-in alerts.
---

37signals was moving HEY, its email service, from the cloud to its own datacenters. Soon after the inbound mail servers moved, customers reported that messages from other HEY users were landing in spam. A support manager reproduced it and raised it in chat late on a Friday, where a programmer who wasn't on call happened to see it and stepped in.

The app's own analysis blamed DKIM, the signature that shows an email really comes from its domain. The first response was a temporary change that stopped treating failed checks on hey.com senders as spam. It was live for less than an hour, until the engineer leading the migration got home and moved inbound mail back. The team treated the misfiled messages as data loss, since people would probably never look for them: scripts removed the spam flag and emailed every affected customer with links to what they had missed.

The later investigation found that DKIM was fine. The failing check was SPF, which lists the addresses allowed to send for a domain. The app recorded any failure of the combined check as a DKIM failure, so its message pointed the wrong way. With mail now staying inside the datacenter, the servers saw the load balancer's private address instead of a listed public one. Trusting private addresses would have given attackers a way around the check, so the operations team changed the network instead: a load balancer rule makes this internal mail appear to come from one of the company's public addresses. The migration then carried on.

## Key lessons

- Moving servers can change the source address other systems see, so check anything that trusts an address, such as SPF, before you switch.
- Make error messages name the check that really failed; a misleading one sends responders after the wrong cause.
- Roll back first and investigate later when the change is easy to undo.
- Treat hidden messages like lost data: restore them and tell each affected customer.
- Fix the cause rather than loosening a security check to make the symptom go away.

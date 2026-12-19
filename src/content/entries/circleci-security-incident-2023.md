---
title: CircleCI Jan 4, 2023 security incident report
seoTitle: CircleCI security breach
url: https://circleci.com/blog/jan-4-2023-incident-report/
archiveUrl: https://web.archive.org/web/20261205142822/https://circleci.com/blog/jan-4-2023-incident-report/
company: CircleCI
publishedAt: 2023-01-12
addedAt: 2026-12-08
kind: postmortem
domains: [security, infra]
tags: [breach, session-hijacking, secrets, token-rotation, ci-cd]
difficulty: intermediate
tldr: Malware on one engineer's laptop stole a logged-in session, letting an attacker into production and out with customers' CI secrets and tokens.
incident:
  date: 2022-12-16
  duration: unauthorised access from 16 to 22 December 2022; customers alerted 4 January 2023
  severity: critical
  rootCause: Malware that antivirus missed stole a valid, two-factor-backed SSO session from an engineer whose access let them create production tokens.
  impact: Customer environment variables, keys and tokens were taken from production data stores, and every customer was told to rotate their secrets.
---

The attacker never needed a password. Malware on an engineer's laptop copied a live single sign-on session cookie, which had already passed two-factor authentication, and the attacker used it to act as that engineer from elsewhere. That engineer could generate production access tokens, so the attacker reached customer data stores and copied environment variables, tokens and keys. The data was encrypted at rest, but the keys could be read from a running process.

CircleCI first heard something was wrong when a customer reported suspicious GitHub OAuth activity. Over the following days it cut off the engineer's access, removed production access from almost all staff, rotated production hosts, revoked API tokens and worked with GitHub, Bitbucket and AWS to rotate customers' credentials. It asked every customer to rotate all secrets stored in CircleCI.

## Key lessons

- Two-factor authentication doesn't help once a session is stolen; shorten session lifetimes and re-check for sensitive actions.
- Limit how many people can reach production, and make that access temporary.
- Prefer short-lived, narrowly scoped credentials, like OIDC and GitHub Apps, over long-lived secrets.
- Plan how you'd rotate every customer credential at once, because you may need to.

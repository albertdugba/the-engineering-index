---
title: Update on the May 2026 GitHub security incident
seoTitle: GitHub security breach via VS Code extension
url: https://blog.github.com/security/update-on-the-may-2026-github-security-incident/
archiveUrl: https://web.archive.org/web/20261218113917/https://blog.github.com/security/update-on-the-may-2026-github-security-incident/
company: GitHub
publishedAt: 2026-12-10
addedAt: 2026-12-17
kind: postmortem
domains: [security, testing, infra]
tags: [supply-chain, vs-code-extensions, oauth-tokens, github-actions, secrets-rotation, canary-tokens]
difficulty: intermediate
tldr: A poisoned VS Code extension stole an employee's GitHub CLI token, and within hours an attacker had copied about 4,300 internal repositories and pulled secrets out of Actions workflows.
incident:
  date: 2026-05-18
  duration: about five days until contained
  severity: critical
  rootCause: A malicious auto-update of the Nx Console VS Code extension harvested an employee's GitHub CLI OAuth token, which the attacker used to run secret-dumping Actions workflows and bulk-download internal repositories.
  impact: About 4,300 GitHub-internal repositories were copied and secrets from 11 internal repositories exposed, including the GitHub Enterprise Server update-signing key. Customer repositories were not accessed, but some internal repositories held customers' operational and contact details.
---

A GitHub employee had Nx Console, a popular open-source VS Code extension, installed. On 18 May a malicious version was published to the marketplace as part of a wider attack on the Nx ecosystem, the extension updated itself, and it sent the employee's GitHub CLI OAuth token to the attacker. Within minutes the attacker pushed Actions workflows to internal repositories that printed the secrets available to them, then deleted the runs to hide the logs. Credentials taken this way let the attack spread to 11 repositories, and over the next hours the attacker downloaded and cloned about 4,300 private internal repositories. On the following two days a few of the stolen tokens were used to search the internal API and Slack for more secrets.

Detection fired about 85 minutes in, on the unusual pairing of deleted workflow runs and bulk archive downloads, and canary tokens later caught the Slack and API probing. Deleting the runs didn't hide much: audit logs recorded which secrets each workflow received. GitHub treated every exposed secret as compromised without waiting to prove misuse, rotated them in order of privilege, and paused production deploys for about eight hours while the riskiest ones changed. One copied repository held the key that signs GitHub Enterprise Server update packages, so it was rotated early and administrators were asked to rotate their keys too. Because the copied code included load balancer and cache configuration, the edge was hardened against denial-of-service as well.

The update was published months later because a third party had to review everything copied, to find customer-provided information in internal repositories; affected customers were notified in December. Changes include an allowlist and update controls for editor extensions, automatic revocation of tokens that behave oddly, workflow logs that can't be erased by deleting the run, pinning third-party Actions to commit SHAs, and limiting Slack apps to trusted networks. GitHub also notes that deactivating or reinstalling a Slack app does not change its token: it has to be fully uninstalled and installed again.

## Key lessons

- Editor extensions and other developer tools run with the developer's full access, so treat them as supply-chain dependencies and control what can auto-update.
- When secrets are exposed, rotate them all, most privileged first, rather than investigating each one before acting.
- Make forensic records, such as audit logs of which secrets a job received, impossible for an attacker with ordinary access to delete.
- Canary tokens are cheap and turn an attacker's search for credentials into an early alert.
- Know exactly how each third-party integration's tokens are revoked; "reinstall" may not rotate anything.

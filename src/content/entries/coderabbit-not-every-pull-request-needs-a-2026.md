---
title: "Not Every Pull Request Needs a Human: Inside Risk-Based Auto-Approvals"
seoTitle: CodeRabbit risk-based pull request auto-approvals
url: https://www.coderabbit.ai/blog/not-every-pull-request-needs-a-human
company: CodeRabbit
publishedAt: 2026-12-21
addedAt: 2026-12-25
kind: practice
domains: [developer-experience, ai, testing]
tags: [code-review, pull-requests, branch-protection, automation, risk-assessment]
difficulty: intermediate
tldr: CodeRabbit explains how risk-based automated approvals cut human pull request reviews to under six percent in their monorepo, using branch protections and incident tracking as safeguards.
---

CodeRabbit transitioned their monorepo from having humans review 86.5 percent of pull requests down to 5.8 percent over a twelve-month period, reducing P90 merge times from 120 hours to 25. The approach hinges on treating pull request approvals separately from merge permissions: branch rules, code owner requirements, and required continuous integration checks stay mandatory, while an automated tool supplies an approving review for low-risk changes.

The evaluation process grades each pull request by merge and security risk, verifying that comments are addressed and head commits have not moved before granting approval. Granular configuration rules allow teams to enforce tighter limits or disable auto-approvals entirely for sensitive file paths or less experienced author groups. The authors advise rolling out such automation progressively, starting by treating the bot as an additional approver alongside humans, and monitoring rollback frequencies and major incidents per thousand merged changes to validate safety. The article doubles as documentation and marketing for CodeRabbit's commercial auto-approval feature.

## Key lessons

- Decouple review approval from merge execution so branch protections and status checks remain independent safety nets.
- Adopt automated review gradually by pairing bot approvals alongside mandatory human sign-offs before lowering approval counts.
- Configure path- and author-based overrides so critical subsystems and newer contributors continue to require human oversight.
- Monitor post-merge signals such as rollback frequency and incidents per thousand merged changes to decide whether to adjust automation thresholds.

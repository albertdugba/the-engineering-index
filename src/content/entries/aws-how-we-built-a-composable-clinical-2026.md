---
title: How we built a composable clinical data layer at Merck & Co., Inc.
url: https://aws.amazon.com/blogs/architecture/how-we-built-a-composable-clinical-data-layer-at-merck-co-inc/
archiveUrl: https://web.archive.org/web/20261219190801/https://aws.amazon.com/blogs/architecture/how-we-built-a-composable-clinical-data-layer-at-merck-co-inc/
company: AWS
publishedAt: 2026-12-17
addedAt: 2026-12-19
kind: architecture
domains: [data, cloud]
tags: [aws-lambda, aws-step-functions, serverless, clinical-data, data-pipelines]
difficulty: intermediate
tldr: Merck and AWS built a serverless clinical data layer that decouples data transformation steps from orchestration, compiling declarative JSON specifications into Step Functions workflows with end-to-end traceability.
---

Clinical trial pipelines at Merck involve thousands of disparate data operations, including medical coding against standardized dictionaries, masking sensitive patient details, and converting trial records into regulatory SDTM formats. Tightly coupling these steps into rigid applications made reuse difficult and required engineering changes for each new study. To solve this, Merck and AWS Professional Services built the Clinical Data Layer (CDL), decoupling standalone clinical capabilities from study-specific orchestration.

Under CDL, capabilities are packaged as independent, versioned AWS Lambda functions (or AWS Fargate tasks for larger workloads) and registered in Amazon OpenSearch Service alongside metadata defining their inputs, outputs, and permissions. Workflow authors define study pipelines as declarative JSON specifications stored in Amazon S3. An execution engine resolves these specifications against the registry and compiles them into AWS Step Functions state machines. Step Functions task tokens suspend workflows whenever human input is required—such as prerequisite validation or manual coding review—and resume execution once approvals are logged.

Operating at scale revealed several friction points. User directory groups multiplied rapidly with each study stage, requiring an overhaul of entitlement design to prevent hitting directory limits. Masking policies also had to be reconciled continuously against ephemeral data snapshots rather than static schemas. In production, CDL generates SDTM data packages within seven days of the first patient infusion and runs recurring daily transformations automatically, while an audit decorator records every step, input, and approval to ensure complete regulatory traceability.

## Key lessons

- Treat reusable processing functions as discrete products by giving them formal versioning, interface contracts, and searchable metadata.
- Separate declarative workflow intent from execution machinery so pipelines can be audited, compared, and composed dynamically.
- Use callback tokens to embed human checkpoints into automated orchestration workflows while maintaining a unified audit trail.
- Resist consolidating distinct process variants into a single generic workflow template, as dedicated workflows reduce blast radius and simplify testing.

---
title: "Meet Michelangelo: Uber's machine learning platform"
url: https://www.uber.com/blog/michelangelo-machine-learning-platform/
archiveUrl: https://web.archive.org/web/20260213043640/https://www.uber.com/blog/michelangelo-machine-learning-platform/
lastChecked: 2026-12-07
company: Uber
publishedAt: 2017-09-05
addedAt: 2026-12-07
kind: architecture
domains: [ml, data]
tags: [ml-platform, feature-store, model-serving, spark, mlops]
difficulty: intermediate
tldr: The post that popularised the idea of an end-to-end ML platform and a shared feature store.
---

Before Michelangelo, Uber's data scientists built and deployed models in ad hoc ways that were hard to reproduce or scale. Michelangelo was built to cover the whole workflow: managing data, training, evaluating and deploying models, making predictions and monitoring them.

It combines open-source parts (HDFS, Spark, Samza, Cassandra, MLlib, XGBoost and TensorFlow) with in-house components. The best-known idea is the feature store: a shared, curated set of features teams can discover and reuse across models, for both batch training and low-latency online predictions. The post uses UberEATS delivery-time estimates as a worked example.

## Key lessons

- Most ML effort goes into data and deployment, not modelling; platforms should target that.
- A shared feature store avoids duplicated work and keeps training and serving consistent.
- Standardise the path to production so models are reproducible and monitored.
- Prefer mature open source where it exists and build only the missing pieces.

---
title: "Channel File 291 incident: root cause analysis"
seoTitle: CrowdStrike Falcon outage (Channel File 291)
url: https://www.crowdstrike.com/en-us/blog/channel-file-291-rca-available/
archiveUrl: https://web.archive.org/web/20261202004848/https://www.crowdstrike.com/en-us/blog/channel-file-291-rca-available/
company: CrowdStrike
publishedAt: 2024-08-06
addedAt: 2026-12-07
kind: postmortem
domains: [security, infra]
tags: [windows, kernel, config-deploys, validation, staged-rollout]
difficulty: intermediate
tldr: A routine content update to CrowdStrike's Windows sensor crashed millions of machines worldwide, because a config file had one more field than the code that read it.
incident:
  date: 2024-07-19
  duration: hours for many customers; about 99% of sensors back online by July 29
  severity: critical
  rootCause: A content update supplied 21 input fields where the sensor's interpreter expected 20, and neither validation nor a runtime bounds check caught the out-of-bounds read.
  impact: Windows machines running the sensor crashed and failed to boot worldwide, grounding flights and disrupting hospitals, banks and broadcasters.
---

On 19 July 2024 CrowdStrike pushed a routine content update, a "channel file" telling its Windows security sensor what to look for. The sensor runs in the operating system kernel, so when the update made it read past the end of an array, the machine crashed, and kept crashing on reboot. It was one of the largest IT outages ever.

The root cause analysis explains the mismatch. A template type defined 21 input fields, but the code feeding the content interpreter supplied only 20. Earlier updates of that type never used the 21st field, so the bug stayed hidden until this update did. The content validator had a logic error that let it through, there was no runtime bounds check, and the update went to every customer at once rather than in stages. Each gap alone would have been survivable.

Recovery was slow because affected machines couldn't boot far enough to receive a fix; many needed hands-on repair, sometimes with encryption recovery keys. CrowdStrike's fixes include validating field counts when content is built, adding runtime bounds checks, testing more combinations of template inputs, staging content updates in rings with customer control over timing, and independent code reviews.

## Key lessons

- Treat configuration and content updates with the same caution as code: they can crash things just as hard.
- Roll out everything in stages, especially anything running in the kernel.
- Validate inputs at build time and check bounds at run time; don't rely on one layer.
- Think about recovery when machines can't boot: remote fixes don't reach them.

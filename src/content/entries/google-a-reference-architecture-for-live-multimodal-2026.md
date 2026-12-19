---
title: A reference architecture for live multimodal agents
url: https://cloud.google.com/blog/topics/consulting/a-reference-architecture-for-live-multimodal-agents
archiveUrl: https://web.archive.org/web/20261218124446/https://cloud.google.com/blog/topics/consulting/a-reference-architecture-for-live-multimodal-agents
company: Google
publishedAt: 2026-12-11
addedAt: 2026-12-19
kind: architecture
domains: [ai, cloud, infra]
tags: [gemini, multimodal, webrtc, voice-agents, streaming]
difficulty: intermediate
tldr: Google Cloud outlines a reference architecture that decouples real-time media transport, stateful orchestration, and asynchronous telemetry for low-latency live voice and video AI agents.
---

Traditional conversational AI architectures rely on multi-hop pipelines that convert speech to text, invoke a language model, and synthesize text back to speech. This pipeline introduces noticeable latency, strips emotional nuance and pacing, and struggles with natural user interruptions. Modern multimodal models process audio, video, and text natively in a single real-time stream, but supporting continuous low-latency media streams requires fundamentally rethinking system design.

The article proposes a decoupled reference architecture composed of three main layers. A real-time media gateway connects web and mobile clients using WebRTC or WebSockets to stream packets every 20 to 40 milliseconds, providing echo cancellation and immediate audio playback flushing during barge-in interruptions. Behind it, a stateful session orchestrator manages conversation context, memory stores, background sub-agents, and parallel guardrails. Finally, an asynchronous telemetry layer operates off the live path to collect time-aligned multimodal logs, run automated evaluations, and flag problematic interactions.

To operate these systems reliably, the author highlights patterns such as non-blocking execution for long-running tools, proactive sliding-window context compression to handle unbounded streaming data, and session hibernation to curb infrastructure costs. The article ends by directing readers to the Gemini Live API documentation and Google Cloud Consulting services.

## Key lessons

- Decouple real-time media transport from orchestration and tool execution so backend operations do not block audio streams.
- Implement barge-in rollback at the media gateway to cancel ongoing agent playback the moment a user interrupts.
- Use sliding-window context compression and state summaries to prevent continuous streaming audio and video from exhausting model context windows.
- Keep telemetry and policy evaluations off the critical request path while capturing time-aligned multimodal data for debugging speech and turn-taking quality.

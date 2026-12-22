---
title: How we built UDP flood protection for Cloudflare Realtime
seoTitle: Cloudflare UDP flood protection for STUN and TURN
url: https://blog.cloudflare.com/dos-protection-stun-turn/
archiveUrl: https://web.archive.org/web/20261222182924/https://blog.cloudflare.com/dos-protection-stun-turn/
company: Cloudflare
publishedAt: 2026-12-22
addedAt: 2026-12-22
kind: architecture
domains: [networking, security, infra]
tags: [ebpf, stun, turn, udp, ddos-mitigation, webrtc]
difficulty: intermediate
tldr: Cloudflare replaced a shared egress rate limit on STUN and TURN with an eBPF socket filter that drops malformed UDP packets and validates active relay allocations before reaching userspace.
---

Cloudflare Realtime operates public STUN and TURN endpoints to help WebRTC clients discover their public addresses and relay media streams. Because TURN services listen on well-known UDP ports like 3478 and 443 to bypass strict firewalls, they routinely receive port scans, invalid packets, and UDP floods. Previously, these services sat behind a generic egress packet-per-second threshold designed to prevent outbound reflection attacks. During a 2025 attack, this shared budget was exhausted, causing edge servers to drop legitimate user packets alongside attack traffic.

To resolve this without penalising valid traffic, the team built a protocol-aware packet filter in eBPF. Although eXpress Data Path (XDP) provides the highest performance by dropping packets at the network card, using it would run the inspection logic on every packet arriving at the interface, adding nanoseconds of latency to all edge services. Instead, they attached an eBPF socket filter hook after the Linux routing layer. This ensures only packets routed specifically to the media server sockets are evaluated.

The filter validates STUN packet structures against RFC 8489. For stateful TURN media packets, the userspace process synchronises active relay allocation state into an eBPF map. The socket filter then checks whether incoming packets match an active allocation and drops unallocated noise before reaching userspace. Combined with per-user rate limiting, the filter protects services from severe bursts without triggering cross-tenant throttling.

## Key lessons

- Shared, service-wide rate limits turn volumetric attacks into self-inflicted denial of service for legitimate users sharing the same pool.
- Evaluate packet filtering hooks based on blast radius: running early hooks like XDP on shared interfaces can add latency to all traffic, whereas socket filters run only on targeted sockets.
- Stateful protocol filtering can remain in kernel space by having userspace daemons replicate connection state into kernel-accessible maps.

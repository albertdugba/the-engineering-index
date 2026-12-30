---
title: Accelerating Meta’s Migration to Post-Quantum Cryptography
seoTitle: Meta post-quantum cryptography migration
url: https://engineering.fb.com/2026/12/21/security/accelerating-metas-migration-to-post-quantum-cryptography/
archiveUrl: https://web.archive.org/web/20261223082948/https://engineering.fb.com/2026/12/21/security/accelerating-metas-migration-to-post-quantum-cryptography/
company: Meta
publishedAt: 2026-12-21
addedAt: 2026-12-21
kind: migration
domains: [security, infra]
tags: [post-quantum-cryptography, cryptography, encryption, tls, ml-kem]
difficulty: intermediate
tldr: Meta is accelerating its transition to hybrid post-quantum cryptography across encryption and authentication, aiming to mitigate classical cryptographic weaknesses by the end of 2027.
---

Meta is shortening its timeline to transition internal and customer-facing systems to post-quantum cryptography (PQC), setting an end-of-2027 target for planned mitigations. Recent research into AI-assisted cryptanalysis lowered estimated security margins for existing public-key algorithms. While classical standards are not immediately broken, the company decided to treat migration as an immediate necessity rather than waiting for quantum hardware to materialise. The effort relies on NIST-standardised algorithms, deploying ML-KEM for key establishment and ML-DSA for digital signatures.

Previous efforts prioritised encryption at transit to prevent store-now-decrypt-later attacks, including transport-layer upgrades and early hybrid end-to-end encryption rollouts on WhatsApp. The accelerated strategy expands immediately to authentication and identity verification. Because hybrid-encrypted sessions can still be compromised if underlying certificates or signature chains rely purely on classical algorithms, Meta is migrating certificate authorities, software signing mechanisms, and embedded hardware trust anchors that cannot easily be patched after deployment.

To manage the scale of the transition, Meta built automated inventory tools that scan repositories daily for legacy elliptic-curve and RSA usage, pairing static findings with production monitoring. The internal key store now defaults new asymmetric keys to reviewed hybrid implementations, and algorithm transitions are embedded directly into standard key-rotation workflows. Where external dependencies prevent immediate PQC adoption, systems are temporarily shifted to larger classical curves like P-384 while retaining the architectural agility to adopt alternative post-quantum primitives such as HQC or SLH-DSA.

## Key lessons

- Hybrid schemes combining classical and post-quantum algorithms provide defence in depth while newer cryptographic primitives continue to be vetted.
- Upgrading encryption alone leaves systems exposed if authentication, certificates, and signing mechanisms still depend on classical trust anchors.
- Embedding algorithm migrations into existing key-rotation pipelines avoids the need for bespoke, service-by-service migration projects.
- Pairing static repository scanners with active production monitoring is essential for uncovering both dormant and actively exercised legacy cryptography.

---
title: The round trip from Accra
url: https://dekka.cloud/research/round-trip-from-accra
archiveUrl: https://web.archive.org/web/20261208132345/https://dekka.cloud/research/round-trip-from-accra
company: Dekka
publishedAt: 2026-11-25
addedAt: 2026-12-08
kind: architecture
domains: [networking, cloud, frontend, performance]
tags: [latency, west-africa, ghana, submarine-cables, hosting, benchmarks]
difficulty: intermediate
featured: true
pinned: true
tldr: Measured from Accra, a server in Frankfurt is 109 ms away and one in Johannesburg 169 ms, because traffic goes via London; 20 sequential calls take 39 ms locally and over 2 seconds abroad.
---

Many apps used in Ghana run on servers in Europe or the US, so every request crosses an ocean and back. Dekka, which runs cloud hosting in Accra, wanted to put numbers on that. It deployed the same open-source Go benchmark on four servers, in Accra, Johannesburg, Frankfurt and Northern Virginia, and probed them from Accra every 15 minutes for most of a day. It timed new connections, sequential API calls, page loads and downloads, and traced the routes. Volunteer probes in Lagos, Cotonou, Freetown and Ouagadougou added a wider West African view.

The round trip was under 2 ms to the Accra server, 109 ms to Frankfurt, and about 170 ms to both Johannesburg and Virginia. That gap compounds: an app that makes 20 calls one after another waited 39 ms with a local server, 2.2 seconds with Frankfurt and 3.4 seconds with the other two. The route explained the surprises. Traffic to all three foreign servers left Ghana on the WACS submarine cable to London first, so Johannesburg, the closest by distance, was reached by a path roughly three times longer than a straight line. Elsewhere in West Africa the results varied: Lagos was 7 ms from Accra, while Cotonou's traffic appeared to detour through Europe.

The write-up is clear about its limits. The Accra probe sat in the same data centre as the Accra server, so those figures are a best case, and mobile networks weren't tested. It also ends by pitching Dekka's own hosting in Accra.

## Key lessons

- Distance on a map doesn't predict latency; the route does, so measure from where your users actually are.
- Latency multiplies with sequential calls, so batching or parallelising requests matters most for users far from your servers.
- Keep connections open and use HTTP/2 or HTTP/3 to avoid paying for new handshakes on every request.
- A CDN speeds up static files, but reads and writes to your data still travel to wherever the server is.

# Feed trigger

A tiny Cloudflare Worker that starts the **Refresh feed** GitHub workflow (`.github/workflows/feeds.yml`) on time.

GitHub's own schedule puts runs in a queue and often starts them hours late, or skips them. Cloudflare cron triggers
fire on the minute, so this Worker presses "Run workflow" at 14:17 and 21:47 UTC, Monday to Friday
(9:17 am and 4:47 pm New York in winter). The refresh itself still runs in GitHub Actions, exactly as before.
The GitHub schedule stays as a backup: a second run with nothing new commits nothing.

It has no public URL and does nothing except on its cron.

## One-time setup

1. **Create a GitHub token.** GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens →
   Generate new token.
   - Repository access: _Only select repositories_ → `the-engineering-index`.
   - Permissions: _Actions_ → **Read and write**. Nothing else.
   - Pick an expiry you're happy with, and put a reminder in your calendar to renew it.

2. **Give it to the Worker** (run from the repo root, then paste the token when asked):

   ```bash
   npx wrangler secret put GITHUB_TOKEN --config workers/feed-trigger/wrangler.jsonc
   ```

   The first time, this creates the Worker in your Cloudflare account. The token is stored encrypted by Cloudflare,
   never in the repo.

3. **Deploy:**

   ```bash
   npx wrangler deploy --config workers/feed-trigger/wrangler.jsonc
   ```

## Changing the times

Edit `triggers.crons` in `wrangler.jsonc` (UTC), keep the schedule in `feeds.yml` the same, and deploy again.

## Checking it works

- Cloudflare dashboard → Workers & Pages → `engineering-index-feed-trigger` → Logs shows each trigger, and any error
  from GitHub (for example `401` when the token has expired).
- On GitHub, runs it starts appear under Actions → Refresh feed with the event **workflow_dispatch**.

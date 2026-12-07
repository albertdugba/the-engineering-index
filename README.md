# Eng Postmortems

How real engineering teams fail, recover and build. A reading library of company engineering
write-ups (postmortems, incident reports, architecture and migration stories, practices across
AI, ML, fintech, ops/SRE, cloud, data and security), plus a feed of new posts from 37
engineering blogs.

We never republish articles. Each curated entry is our own summary and key lessons, with a link
to the original and a Wayback Machine copy for when the original disappears.

## Running it

Needs Node 24 (`.nvmrc`).

```sh
nvm use
npm install
npm run dev          # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server. Run `npm run search:dev` once first if you want search to work in dev. |
| `npm run build` | Static build to `dist/`, then the Pagefind search index. |
| `npm run preview` | Serve `dist/` with Astro. |
| `npm run check` | Type-check Astro and TypeScript, and validate every entry against the schema. |
| `npm run feeds` | Fetch all blogs in `src/data/sources.yaml` and rewrite `src/data/feed.json`. |
| `npm run links` | Check every curated entry's original URL; mark moved or broken links. |
| `npm run archive` | Add a Wayback Machine `archiveUrl` to entries that don't have one (`-- --all` to refresh). |
| `npm run deploy` | Build and deploy to Cloudflare with Wrangler (needs `npx wrangler login` once). |

## Adding content

**A curated entry:** add a markdown file to `src/content/entries/`, copying an existing one.
The schema in `src/content.config.ts` lists the fields; categories live in
`src/lib/taxonomy.ts`. Postmortems and incidents need an `incident` block. Then run
`npm run archive` to fill in `archiveUrl`, and `npm run check`.

**A blog for the feed:** add it to `src/data/sources.yaml` and run `npm run feeds`. For blogs
that also post business news, set `requireMatch: true` so only posts that look like engineering
(by the rules in `scripts/classify.ts`) are kept.

Readers can suggest either through the GitHub issue templates in `.github/ISSUE_TEMPLATE/`.

## Automation (GitHub Actions)

- **`ci.yml`**: on every push and pull request, runs `check` and `build`.
- **`feeds.yml`**: daily at 06:17 UTC (and on demand), refreshes `feed.json` and commits it to
  `main` when posts changed. That push redeploys the site.
- **`links.yml`**: Mondays at 07:43 UTC, runs `links` and `archive` and opens a pull request
  (branch `chore/link-check`) when a link moved or broke, so a person reviews every change.
  When a link is marked broken, the site points readers to the archived copy.

For the link-check pull requests, allow Actions to create pull requests: repo Settings →
Actions → General → Workflow permissions → "Allow GitHub Actions to create and approve pull
requests".

## Deploying to Cloudflare

The site is fully static and is served as Cloudflare Workers static assets (`wrangler.jsonc`).
Unknown paths get `404.html` with a 404 status; `public/_headers` sets security and cache headers.

1. Push the repo to GitHub.
2. In Cloudflare: Workers & Pages → Create → Import a repository. Build command
   `npm run build`, deploy command `npx wrangler deploy`. Set the environment variable
   `NODE_VERSION=24`.
3. Update `SITE.url` and `SITE.repo` in `src/lib/site.ts` (and `site` in `astro.config.mjs`) to
   the real domain and repo, so canonical URLs, RSS, the sitemap and social previews are right.

Every push to `main`, including the daily feed commit, then redeploys automatically.

To try the production build locally: `npm run build && npx wrangler dev` (http://localhost:8787).

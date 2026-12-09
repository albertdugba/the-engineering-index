# The Engineering Index

How real engineering teams build, ship, break and learn.

**[engineeringindex.dev](https://engineeringindex.dev)**

- **Library**: hand-picked engineering write-ups (postmortems, architecture, migrations, practice), each with our own summary and key lessons.
- **Postmortems**: an index of public incidents with root cause, impact, duration and severity.
- **Feed**: new posts from 190+ company engineering blogs, updated daily.
- **Companies and topics**: everything by company, and by topic (AI, fintech, ops, cloud, data and more).

We never republish articles. Every entry links to the original, plus an archived copy in case it disappears.

## Quick start

Needs Node 24.

```sh
nvm use
npm install
npm run dev        # http://localhost:4321
```

## Commands

| Command                  | What it does                                        |
| ------------------------ | --------------------------------------------------- |
| `npm run dev`            | Start the dev server                                |
| `npm run build`          | Build the site and search index into `dist/`        |
| `npm run check`          | Type-check and validate every entry                 |
| `npm run feeds`          | Refresh the blog feed                               |
| `npm run draft -- <url>` | Draft a new entry with AI (needs `GEMINI_API_KEY`)  |
| `npm run archive`        | Add archive links to entries missing one            |
| `npm run pick`           | List the feed posts the daily auto-draft would pick |

Others: `links` (check original links), `favicons` and `covers` (logos and preview images),
`search:dev` (search in dev), `colors`, `icons`.

## Adding content

- **A write-up**: copy a file in `src/content/entries/`, or run `npm run draft -- <url>` and edit
  the draft. Then run `npm run archive` and `npm run check`.
- **A blog for the feed**: add it to `src/data/sources.yaml`.
- **A company logo**: add its website to `src/data/companies.yaml` and run `npm run favicons`.

## How it stays up to date

GitHub Actions in `.github/workflows/`:

- **Daily**: fetches new blog posts and commits them, which redeploys the site.
- **Weekly**: checks every original link and opens a pull request if one moved or broke.
- **Daily, after the feed**: picks up to two new feed posts worth a write-up (incident reports,
  architecture, migrations) and AI drafts each one as a pull request. Run it by hand from the
  Actions tab to draft more.
- **On request**: label a "Suggest a post" issue `write-up` and AI drafts the entry as a pull
  request.

Nothing AI-drafted goes live until a person reviews and merges it. A post with a draft pull request,
open or closed, is never drafted again, so closing a pull request rejects that post for good.

To enable this, add a `GEMINI_API_KEY` repo secret, create a `write-up` label, and allow Actions to
create pull requests (Settings → Actions → General).

## Deploying

The site is static and runs on Cloudflare Workers.

1. In Cloudflare, import the GitHub repo. Build command `npm run build`, deploy command
   `npx wrangler deploy`, environment variable `NODE_VERSION=24`.
2. The custom domain `engineeringindex.dev` is set in `wrangler.jsonc`, so the first deploy
   attaches it. The domain must be on the same Cloudflare account.

Every push to `main` redeploys.

## Built with

Astro, Tailwind CSS, Pagefind for search, TanStack AI with Gemini for drafts, and Cloudflare Workers.

## Contributing

Suggestions are welcome as issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for writing guidelines.

## License

The code is [MIT](LICENSE). The write-ups in `src/content/` are © The Engineering Index
contributors, all rights reserved. Linked articles belong to their companies.

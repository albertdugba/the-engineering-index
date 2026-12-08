# Contributing

Thanks for helping. Most contributions are one of three things: a new write-up, a new blog for the
feed, or a fix to the site itself.

## Suggesting without code

Open an issue with one of the templates: **Suggest a post** for a write-up, **Suggest a blog** for
the feed. That's enough; a maintainer will take it from there. For write-ups, a maintainer may
label the issue `write-up`, which drafts a summary with AI and opens it as a pull request; a person
reads the original and edits that draft before it's merged.

## Writing a summary

Each entry in `src/content/entries/` is a markdown file with our own summary of a public
engineering write-up.

- **Use your own words.** Summarise and explain; never copy paragraphs or follow the original
  sentence by sentence. Short quotes (a sentence at most) are fine when the exact wording matters.
- **Stick to what the source says.** Facts, timelines and numbers come from the original post.
  Opinions go in the lessons, clearly as ours.
- **Link the original.** `url` is the company's own post; run `npm run archive` to add an archived copy.
- **Fill the incident block** for postmortems and incidents: date, duration, severity, root cause
  and impact.

The fields are defined in `src/content.config.ts` and the categories in `src/lib/taxonomy.ts`.
Copy an existing entry as a starting point, then run `npm run check`.

Write-ups are all rights reserved, unlike the code. By contributing one, you agree that The
Engineering Index may publish, edit and keep it on the site.

## Adding a blog to the feed

Add it to `src/data/sources.yaml` with its feed URL and default domains, add the company's website
to `src/data/companies.yaml`, then run `npm run feeds` and `npm run favicons`.

## Working on the site

```sh
nvm use
npm install
npm run search:dev   # once, so search works locally
npm run dev
```

- Shared building blocks live in `src/components/ui/` (buttons, icons, headings, stat grids,
  pills, cards) and shared styles (`.card`, `.chip`, `.segmented`) in `src/styles/global.css`.
  Use them before adding new one-off markup.
- Components are grouped by area: `entries/`, `feed/`, `lists/` (filters, paging) and `layout/`.
- Data helpers are in `src/lib/`; scripts that fetch or generate data are in `scripts/`.
- Keep pages static. Interactive pieces are small custom elements in plain TypeScript.

Before opening a pull request, run `npm run check` and `npm run build`.

## Takedown requests

If you represent a company and want something changed or removed, open an issue or contact the
maintainers and we will act on it promptly.

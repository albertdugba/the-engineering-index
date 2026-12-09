export const SITE = {
  name: 'The Engineering Index',
  tagline: 'How real engineering teams build, ship, break and learn.',
  description:
    "An index of the best engineering write-ups (postmortems, architecture, AI, scaling, migrations, etc.) from the teams running the world's systems, each summarised with the lessons pulled out.",
  url: 'https://engineeringindex.dev',
  repo: 'https://github.com/albertdugba/the-engineering-index',
} as const;

export const NAV = [
  { href: '/feed/', label: 'Feed' },
  { href: '/library/', label: 'Library' },
  { href: '/postmortems/', label: 'Postmortems' },
  { href: '/companies/', label: 'Companies' },
] as const;

/** GitHub's mark, for a 24×24 viewBox. */
export const GITHUB_PATH =
  'M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.75 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z';

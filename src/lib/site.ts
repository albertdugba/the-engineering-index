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

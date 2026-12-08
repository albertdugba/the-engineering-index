export const SITE = {
  name: 'The Engineering Index',
  tagline: 'How real engineering teams build, ship, break and learn.',
  description:
    'A curated library of company engineering write-ups: postmortems and outages, AI workflows, architecture, migrations and engineering practices across AI, ML, fintech, ops, cloud and more.',
  url: 'https://theengineeringindex.dev',
  repo: 'https://github.com/albertdugba/the-engineering-index',
} as const;

export const NAV = [
  { href: '/feed', label: 'Feed' },
  { href: '/library', label: 'Library' },
  { href: '/postmortems', label: 'Postmortems' },
  { href: '/companies', label: 'Companies' },
] as const;

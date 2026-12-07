// Single source of truth for site-wide naming and navigation.
// The name is a working title: change it here and it updates everywhere.
export const SITE = {
  name: 'Eng Postmortems',
  tagline: 'How real engineering teams fail, recover and build.',
  description:
    'A curated library of company engineering blog posts: incident postmortems, outages and engineering practices across AI, ML, fintech, ops, cloud and more.',
  url: 'https://eng-postmortems.pages.dev',
  repo: 'https://github.com/your-username/eng-postmortems',
} as const;

export const NAV = [
  { href: '/library', label: 'Library' },
  { href: '/postmortems', label: 'Postmortems' },
  { href: '/feed', label: 'Feed' },
  { href: '/about', label: 'About' },
] as const;

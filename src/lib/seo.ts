// Structured data (schema.org JSON-LD) for search engines. Kept in one place so every page
// describes the site, its pages and its write-ups the same way.
import { SITE } from './site';
import type { Entry } from './entries';
import { DOMAINS, KINDS } from './taxonomy';

export type JsonLd = Record<string, unknown>;

export const abs = (path: string) => new URL(path, SITE.url).toString();

const ORG_ID = abs('/#organization');
const SITE_ID = abs('/#website');

export function organization(): JsonLd {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE.name,
    url: abs('/'),
    logo: { '@type': 'ImageObject', url: abs('/icon-512.png'), width: 512, height: 512 },
    sameAs: [SITE.repo],
  };
}

export function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': SITE_ID,
    name: SITE.name,
    alternateName: 'Engineering Index',
    url: abs('/'),
    description: SITE.description,
    inLanguage: 'en-GB',
    publisher: { '@id': ORG_ID },
  };
}

export function breadcrumbs(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

/** A list page (library, a company, a topic...): what it is and the pages it links to. */
export function collection(opts: {
  name: string;
  path: string;
  description: string;
  items?: { name: string; path: string }[];
}): JsonLd {
  return {
    '@type': 'CollectionPage',
    name: opts.name,
    url: abs(opts.path),
    description: opts.description,
    isPartOf: { '@id': SITE_ID },
    ...(opts.items?.length
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: opts.items.length,
            itemListElement: opts.items.slice(0, 50).map((item, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: item.name,
              url: abs(item.path),
            })),
          },
        }
      : {}),
  };
}

/** A write-up page: our summary of a company's original post, which it cites. */
export function article(entry: Entry, path: string, image: string): JsonLd {
  const { data } = entry;
  return {
    '@type': 'Article',
    headline: data.title.length > 110 ? `${data.title.slice(0, 107)}…` : data.title,
    name: data.title,
    description: data.tldr,
    url: abs(path),
    mainEntityOfPage: abs(path),
    image: [abs(image)],
    datePublished: data.addedAt.toISOString(),
    dateModified: (data.lastChecked ?? data.addedAt).toISOString(),
    inLanguage: 'en-GB',
    articleSection: KINDS[data.kind].label,
    keywords: [...data.domains.map((d) => DOMAINS[d].label), ...data.tags].join(', '),
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isPartOf: { '@id': SITE_ID },
    about: { '@type': 'Organization', name: data.company },
    // The original write-up this summary is based on, by the company that published it.
    isBasedOn: {
      '@type': 'Article',
      name: data.title,
      url: data.url,
      datePublished: data.publishedAt.toISOString(),
      publisher: { '@type': 'Organization', name: data.company },
    },
  };
}

export function graph(nodes: JsonLd[]): string {
  // Escape "<" so a title can never close the script tag early.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
}

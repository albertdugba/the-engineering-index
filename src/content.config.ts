import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { DIFFICULTY_KEYS, DOMAIN_KEYS, KIND_KEYS, LINK_STATUSES, SEVERITY_KEYS } from './lib/taxonomy';

const entries = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/entries' }),
  schema: z
    .object({
      title: z.string().min(5),
      url: z.url(),
      company: z.string().min(1),
      publishedAt: z.coerce.date(),
      addedAt: z.coerce.date(),

      kind: z.enum(KIND_KEYS),
      domains: z.array(z.enum(DOMAIN_KEYS)).min(1),
      tags: z.array(z.string().regex(/^[a-z0-9-]+$/, 'tags are lowercase-kebab-case')).default([]),
      difficulty: z.enum(DIFFICULTY_KEYS),

      tldr: z.string().min(20).max(240),
      /**
       * What people would type into a search engine to find this, e.g. "Honeycomb ingestion outage".
       * The page's <title> is built from it (see pageTitle in src/lib/entries.ts); the heading keeps `title`.
       */
      seoTitle: z.string().min(5).max(70).optional(),
      /**
       * Leave out to let the home page decide from the entry's score (see src/lib/featured.ts):
       * true always features the entry, false never does.
       */
      featured: z.boolean().optional(),
      /** Keep this entry as the home page's lead story instead of rotating daily. */
      pinned: z.boolean().default(false),

      incident: z
        .object({
          date: z.coerce.date(),
          duration: z.string().optional(),
          severity: z.enum(SEVERITY_KEYS),
          rootCause: z.string(),
          impact: z.string(),
        })
        .optional(),

      archiveUrl: z.url().optional(),
      linkStatus: z.enum(LINK_STATUSES).default('ok'),
      lastChecked: z.coerce.date().optional(),
    })
    .refine((e) => !(e.kind === 'postmortem' || e.kind === 'incident') || e.incident, {
      message: 'postmortems and incident reports need an `incident` block',
      path: ['incident'],
    }),
});

export const collections = { entries };

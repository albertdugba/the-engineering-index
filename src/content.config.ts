import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { DIFFICULTY_KEYS, DOMAIN_KEYS, KIND_KEYS, LINK_STATUSES, SEVERITY_KEYS } from './lib/taxonomy';

/**
 * One curated entry per markdown file in src/content/entries/.
 * The body holds our own summary, then a "## Key lessons" list.
 * We never copy the article itself: `url` points to the original and
 * `archiveUrl` to a Wayback Machine snapshot in case the original disappears.
 */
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

      /** One line shown on cards and in search results. */
      tldr: z.string().min(20).max(240),
      featured: z.boolean().default(false),

      // Incident details: only for postmortems and incident reports.
      incident: z
        .object({
          date: z.coerce.date(),
          duration: z.string().optional(), // human-readable, e.g. "27 minutes", "about 6 hours"
          severity: z.enum(SEVERITY_KEYS),
          rootCause: z.string(),
          impact: z.string(),
        })
        .optional(),

      // Link-rot protection, maintained by scripts/archive-links.ts and scripts/check-links.ts.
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

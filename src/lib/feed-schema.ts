// Shape of src/data/feed.json and src/data/sources.yaml, shared by the fetch script and the site.
// Plain Zod (no astro: imports) so it also runs under Node in scripts/.
import { z } from 'astro/zod';
import { DOMAIN_KEYS, KIND_KEYS } from './taxonomy.ts';

export const sourceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  company: z.string().min(1),
  blogUrl: z.url(),
  feedUrl: z.url(),
  defaultDomains: z.array(z.enum(DOMAIN_KEYS)).default([]),
  requireMatch: z.boolean().default(false),
});
export const sourcesSchema = z.array(sourceSchema).refine((s) => new Set(s.map((x) => x.id)).size === s.length, {
  message: 'source ids must be unique',
});

export const feedItemSchema = z.object({
  id: z.string(),
  sourceId: z.string(),
  company: z.string(),
  title: z.string().min(1),
  url: z.url(),
  publishedAt: z.iso.datetime(),
  /** A short excerpt from the feed's own summary, never the full article. */
  excerpt: z.string().max(300),
  kind: z.enum(KIND_KEYS).nullable(),
  domains: z.array(z.enum(DOMAIN_KEYS)),
});

export const feedFileSchema = z.object({
  generatedAt: z.iso.datetime(),
  sources: z.array(
    z.object({
      id: z.string(),
      company: z.string(),
      blogUrl: z.url(),
      ok: z.boolean(),
      itemCount: z.number().int().nonnegative(),
      lastSuccess: z.iso.datetime().nullable(),
      error: z.string().optional(),
    }),
  ),
  items: z.array(feedItemSchema),
});

export type Source = z.infer<typeof sourceSchema>;
export type FeedItem = z.infer<typeof feedItemSchema>;
export type FeedFile = z.infer<typeof feedFileSchema>;

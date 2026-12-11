// The pure part of scripts/feed-health.ts, covered by scripts/feed-health-report.test.ts.
import type { FeedFile, Source } from '../src/lib/feed-schema.ts';

const DAY = 86_400_000;
/** A blog that hasn't loaded for this many days is reported as failing. */
export const FAILING_DAYS = 3;
/** A blog whose newest post is older than this is reported as quiet. */
export const QUIET_DAYS = 180;
/** Quiet blogs that crossed QUIET_DAYS within this many days are listed first, as new. */
export const NEWLY_QUIET_DAYS = 30;

const days = (from: string, now: number) => Math.floor((now - Date.parse(from)) / DAY);

/** Markdown listing the blogs that need a look; empty when everything is fine. */
export function healthReport(sources: Source[], feed: FeedFile, now: number): string {
  const newest = new Map<string, string>();
  for (const i of feed.items) {
    if ((newest.get(i.sourceId) ?? '') < i.publishedAt) newest.set(i.sourceId, i.publishedAt);
  }

  const failing: string[] = [];
  const quiet: [number, string][] = [];
  for (const s of sources) {
    const health = feed.sources.find((h) => h.id === s.id);
    if (health && !health.ok) {
      const since = health.lastSuccess ? days(health.lastSuccess, now) : null;
      if (since === null || since >= FAILING_DAYS) {
        failing.push(
          `- **${s.company}** (\`${s.id}\`): ${health.error ?? 'failed'}; ${since === null ? 'has never loaded' : `last loaded ${since} days ago`}. ${s.feedUrl}`,
        );
      }
    }
    const latest = newest.get(s.id);
    if (!latest) {
      quiet.push([Infinity, `- **${s.company}** (\`${s.id}\`): no posts at all. ${s.blogUrl}`]);
    } else if (days(latest, now) > QUIET_DAYS) {
      quiet.push([
        days(latest, now),
        `- **${s.company}** (\`${s.id}\`): newest post ${latest.slice(0, 10)} (${days(latest, now)} days ago). ${s.blogUrl}`,
      ]);
    }
  }

  const sections: string[] = [];
  if (failing.length) {
    sections.push(
      `### Failing for ${FAILING_DAYS}+ days (${failing.length})\n\nCheck the feed address still works, or whether the site now blocks feed readers.\n\n${failing.join('\n')}`,
    );
  }
  if (quiet.length) {
    const sorted = quiet.sort((a, b) => a[0] - b[0]);
    const fresh = sorted.filter(([d]) => d <= QUIET_DAYS + NEWLY_QUIET_DAYS).map(([, line]) => line);
    const all = sorted.map(([, line]) => line);
    sections.push(
      `### Went quiet this month (${fresh.length})\n\nNo new post for ${QUIET_DAYS} days. The company may have stopped writing, or moved its blog and left this feed behind (common for blogs that left Medium). If it moved, point the source at the new feed, or use \`format: page\` if the new blog has none.\n\n${fresh.join('\n') || 'None.'}\n\n<details><summary>All quiet blogs (${all.length})</summary>\n\n${all.join('\n')}\n\n</details>`,
    );
  }
  return sections.join('\n\n');
}

// Starts the "Refresh feed" GitHub workflow when Cloudflare's cron trigger fires.
// This is the same as pressing "Run workflow" on GitHub: the refresh itself still runs in GitHub Actions.

export interface Env {
  /** Fine-grained GitHub token for this one repo, with only "Actions: read and write". A Worker secret. */
  GITHUB_TOKEN: string;
  /** owner/name, e.g. albertdugba/the-engineering-index. */
  GITHUB_REPO: string;
  /** The workflow file name, e.g. feeds.yml. */
  GITHUB_WORKFLOW: string;
  /** The branch to run it on. */
  GITHUB_REF: string;
}

// The few parts of Cloudflare's runtime types this Worker uses, so it needs no extra type package.
interface ScheduledController {
  cron: string;
  scheduledTime: number;
}
interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export async function startWorkflow(env: Env, fetcher: typeof fetch = fetch): Promise<void> {
  if (!env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN is not set: run `npx wrangler secret put GITHUB_TOKEN`');

  const url = `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${env.GITHUB_WORKFLOW}/dispatches`;
  const res = await fetcher(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      // GitHub rejects API requests without a User-Agent.
      'User-Agent': 'engineering-index-feed-trigger',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ref: env.GITHUB_REF }),
  });

  // GitHub answers 204 No Content when the run was started (newer API versions may answer 200).
  if (res.status !== 204 && res.status !== 200) {
    const detail = (await res.text()).slice(0, 500);
    throw new Error(`GitHub refused to start ${env.GITHUB_WORKFLOW}: ${res.status} ${detail}`);
  }
}

export default {
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      startWorkflow(env).then(() =>
        console.log(`Started ${env.GITHUB_WORKFLOW} on ${env.GITHUB_REF} (cron "${controller.cron}")`),
      ),
    );
  },
};

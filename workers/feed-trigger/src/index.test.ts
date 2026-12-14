import { describe, expect, it, vi } from 'vitest';
import { type Env, startWorkflow } from './index';

const env: Env = {
  GITHUB_TOKEN: 'test-token',
  GITHUB_REPO: 'owner/repo',
  GITHUB_WORKFLOW: 'feeds.yml',
  GITHUB_REF: 'main',
};

describe('startWorkflow', () => {
  it('asks GitHub to run the workflow on the branch', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }));
    await startWorkflow(env, fetcher as unknown as typeof fetch);

    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.github.com/repos/owner/repo/actions/workflows/feeds.yml/dispatches');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
    expect((init.headers as Record<string, string>)['User-Agent']).toBeTruthy();
    expect(JSON.parse(init.body as string)).toEqual({ ref: 'main' });
  });

  it('fails loudly when GitHub refuses, so the error shows in the Worker logs', async () => {
    const fetcher = vi.fn(async () => new Response('Bad credentials', { status: 401 }));
    await expect(startWorkflow(env, fetcher as unknown as typeof fetch)).rejects.toThrow(/401 Bad credentials/);
  });

  it('fails before calling GitHub when the token is missing', async () => {
    const fetcher = vi.fn();
    await expect(startWorkflow({ ...env, GITHUB_TOKEN: '' }, fetcher as unknown as typeof fetch)).rejects.toThrow(
      /GITHUB_TOKEN/,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});

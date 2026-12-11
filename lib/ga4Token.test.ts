import { generateKeyPairSync, verify } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { reportingToken } from './ga4Token';

it('signs read-only requests and refreshes before token expiry', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  vi.useFakeTimers();
  vi.stubEnv('GA4_SERVICE_ACCOUNT_JSON', JSON.stringify({
    type: 'service_account', client_email: 'test@example.org',
    private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  }));
  const mock = vi.fn(async (url: string, init: { body: URLSearchParams }) => {
    const [header, payload, signature] = init.body.get('assertion')!.split('.');
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    expect(claims.scope).toBe('https://www.googleapis.com/auth/analytics.readonly');
    expect(claims.aud).toBe(url);
    expect(verify('RSA-SHA256', Buffer.from(header + '.' + payload), publicKey, Buffer.from(signature,'base64url'))).toBe(true);
    return Response.json({ access_token: 'demo', expires_in: 3600 });
  });
  vi.stubGlobal('fetch', mock);
  try {
    expect(await reportingToken()).toBe('demo');
    await reportingToken();
    expect(mock).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3550000);
    await reportingToken();
    expect(mock).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

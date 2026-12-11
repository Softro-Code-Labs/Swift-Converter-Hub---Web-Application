import { sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const endpoint = 'https://oauth2.googleapis.com/token';
let cached: { issuer: string; token: string; expires: number } | undefined;

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export async function reportingToken() {
  const file = process.env.GA4_SERVICE_ACCOUNT_FILE;
  const raw = process.env.GA4_SERVICE_ACCOUNT_JSON || (file && await readFile(file, 'utf8'));
  if (!raw) return process.env.GA4_ACCESS_TOKEN;
  const { client_email: issuer, private_key: key, type } = JSON.parse(raw);
  if (type !== 'service_account' || !issuer || !key) throw new Error('Invalid service account');
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.issuer === issuer && cached.expires > now + 60) return cached.token;

  const claims = encode({
    iss: issuer,
    scope: 'https://www.googleapis.com/auth/analytics.readonly',
    aud: endpoint,
    iat: now,
    exp: now + 3600,
  });
  const unsigned = encode({ alg: 'RS256', typ: 'JWT' }) + '.' + claims;
  const signature = sign('RSA-SHA256', Buffer.from(unsigned), key).toString('base64url');
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: unsigned + '.' + signature,
  });
  const response = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    body,
  });
  if (!response.ok) throw new Error('Google token exchange failed');
  const { access_token: token, expires_in: lifetime } = await response.json();
  if (!token || !Number.isFinite(lifetime)) throw new Error('Invalid OAuth response');
  cached = { issuer, token, expires: Date.now() / 1000 + lifetime };
  return token as string;
}

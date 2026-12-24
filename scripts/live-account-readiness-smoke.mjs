import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

// Anonymous configuration smoke only. No student login, database write,
// token logging or persistence. The Google start challenge is stateless.
export async function checkAccountReadiness({ origin, clientId, request = fetch }) {
  if (origin !== 'https://kidscade.revernus.workers.dev' ||
      !/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
    throw new Error('Unexpected account smoke target or public client ID');
  }
  const call = (route, options = {}) => request(origin + route, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    ...options
  });
  const me = await call('/api/account/me');
  if (me.status !== 401 || (await me.json()).error !== 'not_authenticated') {
    throw new Error('Anonymous account configuration check failed');
  }

  const start = (requestOrigin) => call('/api/google/start', {
    method: 'POST',
    headers: { origin: requestOrigin, 'content-type': 'application/json' },
    body: '{}'
  });
  const blocked = await start('https://example.invalid');
  if (blocked.status !== 403) throw new Error('Google origin isolation check failed');

  const challenge = await start(origin);
  if (challenge.status !== 200) throw new Error('Google start configuration check failed');
  const data = await challenge.json();
  if (data.client_id !== clientId || !/^[0-9a-f]{64}$/.test(data.nonce) ||
      !/\bno-store\b/i.test(challenge.headers.get('cache-control') || '')) {
    throw new Error('Google challenge contract check failed');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
    await checkAccountReadiness({
      origin: process.env.KIDSCADE_ORIGIN,
      clientId: config.vars.GOOGLE_CLIENT_ID
    });
    console.log('Anonymous account and Google configuration smoke passed.');
  } catch {
    // Never print response bodies, challenge values or request headers.
    console.error('Anonymous account readiness smoke failed; inspect Worker configuration.');
    process.exitCode = 1;
  }
}

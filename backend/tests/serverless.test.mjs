import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/config/env.js';
import { handler } from '../../netlify/functions/api.mjs';

test('Netlify Function handler responde /api/health (pg Supabase) y /api/auth/demo-accounts', async () => {
  const healthRes = await handler(
    {
      httpMethod: 'GET',
      path: '/.netlify/functions/api/health',
      headers: { host: 'entrenhabitos-app.netlify.app' },
      queryStringParameters: {},
      body: null,
      isBase64Encoded: false
    },
    {}
  );

  assert.equal(healthRes.statusCode, 200);
  const healthBody = JSON.parse(healthRes.body);
  assert.equal(healthBody.status, 'ok');
  assert.equal(healthBody.dbEngine, 'pg');

  const demoRes = await handler(
    {
      httpMethod: 'GET',
      path: '/.netlify/functions/api/auth/demo-accounts',
      headers: { host: 'entrenhabitos-app.netlify.app' },
      queryStringParameters: {},
      body: null,
      isBase64Encoded: false
    },
    {}
  );

  assert.equal(demoRes.statusCode, 200);
  const demoBody = JSON.parse(demoRes.body);
  assert.ok(Array.isArray(demoBody.accounts));
  assert.ok(demoBody.accounts.length >= 5);
});

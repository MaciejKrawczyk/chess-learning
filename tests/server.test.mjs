import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../server.js';

let server;
let url;

before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('serves the app', async () => {
  const r = await fetch(`${url}/`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Opening Trainer/);
});

test('lists opening files', async () => {
  const { files } = await (await fetch(`${url}/api/openings`)).json();
  assert.ok(files.includes('italian-game.json'));
  assert.ok(!files.includes('index.json') && !files.includes('schema.json'));
});

test('blocks path traversal', async () => {
  for (const p of ['/..%2fpackage.json', '/openings/..%2f..%2fetc%2fpasswd', '/%2e%2e/%2e%2e/etc/passwd']) {
    const r = await fetch(`${url}${p}`);
    assert.ok([403, 404].includes(r.status), `${p} -> ${r.status}`);
  }
});

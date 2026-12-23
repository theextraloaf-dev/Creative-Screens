import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { KINDS } from '../content/schema.ts';
import { pull } from './pull-content.mjs';

const FILE = '0f8fad5b-d9cb-469f-a165-70867728950e.webp';
const content = Object.fromEntries(KINDS.map((k) => [k, JSON.parse(fs.readFileSync(`content/${k}.json`, 'utf8'))]));
const published = { version: 7, content: { ...content, clients: [{ ...content.clients[0], logo: `/media/${FILE}` }] } };
let body: unknown = published, status = 200;

const server = http.createServer((req, res) => {
  if (req.headers.authorization !== 'Bearer t') { res.writeHead(401).end(); return; }
  if (req.url === `/published/media/${FILE}`) { res.end('photo'); return; }
  res.writeHead(status, { location: '/sign-in' }).end(JSON.stringify(body));
}).listen(0);
after(() => server.close());
const url = () => `http://localhost:${(server.address() as AddressInfo).port}/`;
const folder = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-pull-')); fs.mkdirSync(path.join(d, 'content')); return d; };

test('writes the published content, its photos and its version', async () => {
  const root = folder();
  assert.deepEqual(await pull({ url: url(), token: 't', root }), { version: 7, photos: 1 });
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'content/clients.json'), 'utf8')).length, 1);
  assert.equal(fs.readFileSync(path.join(root, 'public/media', FILE), 'utf8'), 'photo');
  assert.equal(fs.readFileSync(path.join(root, 'public/content-version.json'), 'utf8').trim(), '{"version":7}');
  assert.equal((await pull({ url: url(), token: 't', root })).photos, 0, 'photos already here are not fetched again');
});

test('stops, and writes no content, when anything is wrong', async () => {
  const cases: [unknown, number, string][] = [
    [published, 302, 't'], [published, 500, 't'], [published, 200, 'wrong'], [{ content }, 200, 't'],
    [{ version: 8, content: { ...content, faq: [] } }, 200, 't'], [{ version: 8, content: { ...content, home: {} } }, 200, 't'],
    [{ version: 8, content: { ...content, clients: [{ ...content.clients[0], logo: '/media/odd.webp' }] } }, 200, 't'],
  ];
  for (const [b, s, token] of cases) {
    body = b; status = s;
    const root = folder();
    await assert.rejects(pull({ url: url(), token, root }));
    assert.deepEqual(fs.readdirSync(path.join(root, 'content')), []);
  }
});

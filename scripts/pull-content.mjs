/* Runs before every build. With CONTENT_URL set (the admin's address) it fetches the version the client last published,
   checks it, downloads its uploaded photos, and only then replaces content/*.json. Anything wrong stops the build, so
   the site that is already live stays as it is. Without CONTENT_URL the build uses the content in this repository. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contentSchema, KINDS, MEDIA_FILE } from '../content/schema.ts';
import { mediaFiles, publishIssues } from '../content/checks.ts';

const AT_ONCE = 6;
const TIMEOUT_MS = 30_000;

async function get(url, token) {
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  // a redirect here is the sign-in page, never the content
  const res = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status !== 200) throw new Error(`${new URL(url).pathname} answered ${res.status}`);
  return res;
}

export function checkPublished(body) {
  if (!Number.isInteger(body?.version)) throw new Error('The published content has no version number');
  const content = contentSchema.parse(body.content);
  const issues = publishIssues(content);
  if (issues.length) throw new Error(`The published content is not complete:\n${issues.map((i) => `- ${i.item}: ${i.message}`).join('\n')}`);
  const files = mediaFiles(content);
  const odd = files.find((f) => !MEDIA_FILE.test(f));
  if (odd) throw new Error(`Unexpected photo name: ${odd}`);
  return { version: body.version, content, files };
}

export async function pull({ url, token, root }) {
  const base = url.replace(/\/+$/, '');
  const { version, content, files } = checkPublished(await (await get(`${base}/published/content.json`, token)).json());

  const media = path.join(root, 'public', 'media');
  await fs.mkdir(media, { recursive: true });
  const have = new Set(await fs.readdir(media));
  const missing = files.filter((f) => !have.has(f));   // names are random and never reused, so a file we have is right
  for (let i = 0; i < missing.length; i += AT_ONCE) {
    await Promise.all(missing.slice(i, i + AT_ONCE).map(async (f) => {
      const bytes = Buffer.from(await (await get(`${base}/published/media/${f}`, token)).arrayBuffer());
      if (bytes.length === 0) throw new Error(`Photo ${f} is empty`);
      await fs.writeFile(path.join(media, f), bytes);
    }));
  }

  for (const kind of KINDS) await fs.writeFile(path.join(root, 'content', `${kind}.json`), `${JSON.stringify(content[kind], null, 2)}\n`);
  // the admin reads this from the live site to say whether a publish has arrived
  await fs.writeFile(path.join(root, 'public', 'content-version.json'), `${JSON.stringify({ version })}\n`);
  return { version, photos: missing.length };
}

async function main() {
  const url = process.env.CONTENT_URL;
  if (!url) { console.info('Content: from this repository (CONTENT_URL is not set)'); return; }
  const { version, photos } = await pull({ url, token: process.env.CONTENT_TOKEN, root: process.cwd() });
  console.info(`Content: published version ${version}, ${photos} new photo(s)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(`Content could not be fetched, so nothing was built.\n${e.message}`); process.exit(1); });
}

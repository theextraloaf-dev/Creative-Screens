/* Makes the pictures shown when a page's link is shared (src/lib/share-pictures.ts says which), before every build:
   1200×630 JPEGs in public/img/share/, cut from each page's own picture around its busiest part (a group of products: from just
   above the tallest). A picture that cannot
   be read stops the build, as the page would name a file that is not there. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { sharePictures } from '../src/lib/share-pictures.ts';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const SIZE = { width: 1200, height: 630 };
const AT_ONCE = 8;

/** how far down a group picture the tallest product starts, as a share of its height */
const GROUP_TOP = 0.16;

/** a group picture's widest part of the sharing shape, starting just above the products */
async function groupCut(image) {
  const { width, height } = await image.metadata();
  const cut = Math.min(height, Math.round((width * SIZE.height) / SIZE.width));
  return image.extract({ left: 0, top: Math.min(Math.round(height * GROUP_TOP), height - cut), width, height: cut });
}

async function make({ src, file, group, path: page }) {
  try {
    const image = sharp(path.join(PUBLIC, src));
    await (group ? await groupCut(image) : image).flatten({ background: '#f3f4f6' }).resize({ ...SIZE, fit: 'cover', position: sharp.strategy.attention })
      .jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(PUBLIC, file));
  } catch (e) {
    throw new Error(`${page}: no sharing picture from ${src}`, { cause: e });
  }
}

const jobs = sharePictures();
await fs.rm(path.join(PUBLIC, 'img/share'), { recursive: true, force: true });
await fs.mkdir(path.join(PUBLIC, 'img/share'), { recursive: true });
for (let i = 0; i < jobs.length; i += AT_ONCE) await Promise.all(jobs.slice(i, i + AT_ONCE).map(make));
console.log(`Sharing pictures: ${jobs.length}`);

/* The shape of everything the client can edit. Shared by the site build, the admin's Worker and its screens.
   These rules say what may be saved as a draft (texts may still be empty); checks.ts says what may be published. */
import { z } from 'zod';

// no generated code: browsers with a strict security policy, and Cloudflare Workers, do not allow it
z.config({ jitless: true });

const SHORT = 160;
const LONG = 1200;
/** a range page's head shows four pictures */
export const RANGE_PHOTOS = 4;

const text = (max: number) => z.string().max(max);
const bi = (max: number) => z.strictObject({ en: text(max), ar: text(max) });
const slug = z.string().max(80).regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/);

/** Pictures live in the site's own folders or among the admin's uploads; nothing else can be referenced. */
export const IMAGE_PATH = /^\/(media|services|subcategories|gifts|clients|video|img)(\/[A-Za-z0-9_-]+)*\/[A-Za-z0-9_-]+\.(webp|jpe?g|png)$/;
export const MEDIA_FILE = /^[a-f0-9-]{36}\.(webp|jpg|png)$/;

const imagePath = z.string().max(200).regex(IMAGE_PATH);
const optionalImage = z.union([z.literal(''), imagePath]);
const look = z.enum(['photo', 'object']);

const coverPhoto = z.strictObject({ src: imagePath, look, render: z.boolean().optional(), twin: z.boolean().optional() });
const galleryPhoto = z.strictObject({ src: imagePath, video: z.string().regex(/^\/video\/[A-Za-z0-9_/-]+\.mp4$/).optional(), render: z.boolean().optional() });
/** `site` and `source` credit a free stock photo; `render` marks a design visual; the client's own photos have none of these */
const typePhoto = z.strictObject({ src: imagePath, site: z.enum(['Unsplash', 'Pexels', 'Pixabay']).optional(), source: z.url({ protocol: /^https$/ }).optional(), render: z.boolean().optional() });
const productPhoto = z.strictObject({ src: imagePath, look });

const rangeType = z.strictObject({ slug, name: bi(SHORT), line: bi(LONG), photo: typePhoto.optional() });
const product = z.strictObject({ slug, name: bi(SHORT), photo: productPhoto.optional() });
/** `cover`: one picture for the whole range, on its card and first on its page. `about`: a longer text further down its page.
    `gallery`: the range's own photos and clips, next in its page's head */
const range = z.strictObject({ slug, name: bi(SHORT), intro: bi(LONG), about: bi(LONG).optional(), cover: imagePath.optional(), gallery: z.array(galleryPhoto).max(RANGE_PHOTOS).optional(), types: z.array(rangeType).max(60), products: z.array(product).max(120) });

/** `about`: a longer text for the service's own page, in place of its short line */
const service = z.strictObject({
  slug, visible: z.boolean(), name: bi(SHORT), line: bi(LONG), about: bi(LONG).optional(),
  photo: coverPhoto.optional(), gallery: z.array(galleryPhoto).max(12), ranges: z.array(range).max(30),
});
const work = z.strictObject({
  slug, visible: z.boolean(), service: slug, year: z.number().int().min(2005).max(2100), sample: z.boolean(), look,
  photos: z.array(imagePath).max(20), title: bi(SHORT), client: bi(SHORT), place: bi(SHORT), line: bi(LONG),
});
const client = z.strictObject({ slug, visible: z.boolean(), name: bi(SHORT), logo: optionalImage });
const question = z.strictObject({ slug, visible: z.boolean(), sample: z.boolean(), question: bi(SHORT * 2), answer: bi(LONG) });
const home = z.strictObject({ topBar: bi(SHORT), headlineStart: bi(40), headlineEnd: bi(40), intro: bi(LONG) });
const link = z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(300)]);
const phone = z.string().max(30).regex(/^[+\d\s()-]*$/);
const settings = z.strictObject({
  whatsapp: phone, phones: z.array(phone).max(6), email: z.string().max(120), address: bi(SHORT * 2), hours: bi(SHORT),
  socials: z.strictObject({ instagram: link, facebook: link, linkedin: link, tiktok: link }),
});

/** Lists hold many items in an order the client chooses; singles are one form each. */
export const LIST_KINDS = ['services', 'work', 'clients', 'faq'] as const;
export const SINGLE_KINDS = ['home', 'settings'] as const;
export const KINDS = [...LIST_KINDS, ...SINGLE_KINDS] as const;
export type ListKind = (typeof LIST_KINDS)[number];
export type SingleKind = (typeof SINGLE_KINDS)[number];
export type Kind = (typeof KINDS)[number];
export const isKind = (k: string): k is Kind => (KINDS as readonly string[]).includes(k);
export const isListKind = (k: string): k is ListKind => (LIST_KINDS as readonly string[]).includes(k);

export const entrySchemas = { services: service, work, clients: client, faq: question, home, settings } as const;
export const contentSchema = z.strictObject({
  services: z.array(service).max(60), work: z.array(work).max(500), clients: z.array(client).max(300), faq: z.array(question).max(60), home, settings,
});

export type Bi = { en: string; ar: string };
export type Service = z.infer<typeof service>;
export type Range = z.infer<typeof range>;
export type RangeType = z.infer<typeof rangeType>;
export type Product = z.infer<typeof product>;
export type Work = z.infer<typeof work>;
export type Client = z.infer<typeof client>;
export type Question = z.infer<typeof question>;
export type Home = z.infer<typeof home>;
export type Settings = z.infer<typeof settings>;
export type Content = z.infer<typeof contentSchema>;
export type ListItem = Service | Work | Client | Question;

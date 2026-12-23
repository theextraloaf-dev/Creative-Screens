# Client admin: architecture

Status: approach approved 23 December 2026; first version in progress on `feat/client-admin`.
Replaces the October choice of Sanity. Reason: its free plan has only Administrator and Viewer roles, and its general
editor is busier than this client needs.

## What it is for

The client can change the site's content without touching code: photos, services, finished jobs, client logos, common
questions, contact details and the homepage's opening words. Layout, fonts, colours, animation and page structure stay
in code, so nothing the client does can break the design.

## The shape

```
 Client's browser                Cloudflare (Extra Loaf's account)               Visitors
 ----------------                ---------------------------------               --------
 Admin screens  -- sign in -->   Cloudflare Access (invited emails only)
       |                                  |
       +------- save / upload ----->  Admin Worker  ---> D1: drafts, versions
                                          |         ---> R2: uploaded photos
                                          | Publish
                                          v
                                   Pages deploy hook
                                          |
                                   Site build: pulls the published content,
                                   checks it, writes static pages  ----------->  the website
```

Three rules hold it together:

1. **The website stays static.** It never talks to the database. If the admin is down, the site is unaffected.
2. **Saving is private, publishing is public.** Save keeps a draft. Publish makes one numbered version of everything.
3. **A bad build never goes live.** If content is missing or invalid the build stops, and Pages keeps the current site.

## Where things live

| Folder | What it holds |
| --- | --- |
| `content/*.json` | The content in the repo: the starting point for the admin, and what a build without the admin uses |
| `content/*.ts` | The shared rules: shape, publish checks, addresses, differences. Used by site, Worker and screens alike |
| `src/data/*.ts` | Thin adapters from `content/` to the shapes the components already use |
| `scripts/pull-content.mjs` | Runs before a build: fetches the published version and its photos |
| `admin/worker/` | The backend (Hono on a Cloudflare Worker) |
| `admin/src/` | The screens (React, Vite) |
| `admin/migrations/` | The database tables |

## Content model

Each text the public sees is a pair: `{ en, ar }`.

| Type | Fields |
| --- | --- |
| Service | name, short line, main photo, extra photos, show on site; its ranges |
| Range (inside a service) | name, explanation; its types (name, line, photo) and products (name, photo) |
| Work | title, client, place, line, service, year, photos, sample tag, show on site |
| Client | name, logo, show on site |
| Question | question, answer, sample tag, show on site |
| Home page | top strip, two headline halves, line under the headline |
| Contact details | WhatsApp, phones, email, address, hours, social links |

A page address (slug) is made from the English name the first time something is saved and never changes after that, so
renaming a service does not break links. A new service gets a general set of quote-form questions; tailored ones are code.

### Missing Arabic

Drafts may be incomplete. Publishing checks everything marked "Show on site" and lists what is missing in plain words,
each with a link to the field. An unfinished item can be hidden, which lets the rest go live. This is stricter than the
October plan (hide it from the Arabic pages only), and avoids Arabic pages with holes and language links to nowhere.
Optional Arabic: product names and the address, which fall back to English as they do today.

## Database (D1)

- `entries(kind, id, position, data, rev, updated_at, updated_by)`: the drafts, one row per item, `data` as JSON.
- `versions(id, content, created_at, created_by)`: every published version, whole. "Undo all changes" and "Go back to
  this version" both copy a version over the drafts.

`rev` guards against two people overwriting each other: a save made on an old copy is refused with a clear message.
The database fills itself from `content/*.json` on first use.

## API

| Route | Does |
| --- | --- |
| `GET /api/state` | All drafts, what has changed, what would stop a publish, the latest version |
| `POST /api/entries/:kind`, `PUT` / `DELETE /api/entries/:kind/:id` | Add, save, delete |
| `PUT /api/order/:kind` | Reorder |
| `POST /api/media`, `GET /media/:file` | Upload and show a photo |
| `GET /site/<path>` | The public site's current photos, for the admin's screens |
| `POST /api/publish`, `POST /api/deploy` | Publish; start the site build again |
| `GET /api/versions`, `POST /api/versions/:id/restore` | History |
| `GET /api/live` | Which version the public site is showing |
| `GET /published/content.json`, `/published/media/:file` | For the site build only |

## Photos

The browser shrinks a photo to at most 1600 px and converts it to WebP before sending, so a phone photo of 8 MB arrives
as a few hundred KB. The Worker checks the real file type and size and stores it under a random name. The build copies
photos into the static site, so visitors never load from the admin. Replacing a stock photo also removes its stock
credit, and the "stock photos" note disappears once a page has none.

## Security

- **Sign-in:** Cloudflare Access with invited emails and one-time codes; no passwords stored by us. The Worker verifies
  the Access token itself on every request, so a misconfigured route still refuses.
- **Site build:** `/published/*` needs a secret token. Hidden items are removed before they leave the Worker.
- **Not built:** the Worker has no rate limit of its own. Everything except `/published/*` is behind the sign-in. Add a
  Cloudflare rate limiting rule for `/published/*` when the admin gets its address.
- **Input:** every write is validated against the shared schema; image paths must match known folders; SVG is refused.
- **Output:** client text is escaped wherever the site writes raw HTML or JSON into a page.
- **Cross-site requests:** writes must come from the admin's own origin.
- **Secrets** live in Cloudflare settings, never in this repository.
- **Local use:** a sign-in bypass works only on `localhost` and only with a variable the dev command sets.

## The screens

One list per type on the left; the item's form on the right; one Publish button that always says how many changes are
waiting. English and Arabic sit side by side. Words are the client's ("Our work", "Show on site"), not ours ("entry",
"slug"). Every destructive step asks first, and history can undo it.

## Setting it up (once, by Extra Loaf)

See `admin/README.md`.

## Later

About page text, "Why choose us" table and process steps; a full-page preview of drafts; a crop tool; per-service
quote questions.

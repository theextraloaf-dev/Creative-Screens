# creativescreens-site (Next.js)

Static bilingual (English default, Arabic RTL) site for Creative Screens. Next.js 16 (App Router, `output: 'export'`), React 19, plain CSS with logical properties, GSAP + ScrollTrigger + Lenis.

**Style (2026-11-20): the light style, sitewide.** It uses cream, ochre, pale sea-blue and peach grounds with warm sepia ink, and lime only on buttons and tags.
- **Type:** giant stacked titles, plus script accents (Yellowtail; Aref Ruqaa in Arabic).
- **Motion:** the paper and its Expedia-style eroded edges are painted by one WebGL canvas behind the page; lines rise in; the welcome statement holds while a trail of same-size cards rises past it on the ochre flood. Pinned lists, a pinned Oman route, and the finished jobs as a lit WebGL row after Biegajaca's works slider (glide, turn, fade under the text, pointer light, snap, drag).
- **Screens:** pinned layouts need at least 768 px wide and 560 px tall; narrower or shorter screens (phones, a phone on its side) get the stacked phone layout. Giant type and pinned columns size by height as well as width. A resize keeps the reader's place.
- **Specs:**
  - `docs/superpowers/specs/2026-11-20-light-style-sitewide-design.md`
  - `docs/superpowers/specs/2026-11-20-clean-light-jobs-gallery-design.md`

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export to out/, then the size report
npm run godaddy    # the same, packed as a zip for GoDaddy Web Hosting (cPanel) in share/godaddy/
```

## Layout
- `src/app/(en)` and `src/app/ar`: one root layout per language (`lang`/`dir` on `<html>`). Pages:
  - `/` (the light homepage with the quote form);
  - `/services/` and `/services/<category>/`;
  - `/work/`, `/about/` and `/privacy/`;
  - each under `/ar/` as well.
- `src/components`: server components, each with its own `.css`. Markup keeps the `data-*` hooks the motion scripts use.
- `src/behaviors`: small DOM behaviours (loader, menu, CTA bar, analytics), started from `Behaviors.tsx` after hydration.
- `src/components/light/parts.tsx`: the shared parts every page is built from (Erode, Kicker, Giant, Ground, ServicesPinned, JobsGallery, JobsDialog, ClosingPanel, ServicesMenu, LightPage). Their styles are in `src/styles/light.css`, and the palette is in `src/styles/tokens.css`.
- `src/scripts/light/`: the light style's motion, loaded lazily by `motion.js` for anything inside `[data-light]`.
  - `reveals.js`, `gallery.js`: the reveals and the jobs gallery.
  - `ground.js`: the WebGL paper and eroded edges behind the page (sections declare `data-ground`).
  - `gallery-gl.js`: the lit WebGL jobs row (WebGL2; without it the gallery keeps its DOM cards).
  - `lightbox.js`, `menu.js`, `dialogs.js`: the dialogs, which also run with reduced motion.
  - Pinned sections are created in page order with `refreshPriority`.
- **Subpages** (after biegajaca-sztuka.pl's): each opens with `PageHead` (breadcrumb with structured data, label, giant two-tone title, lead, the quote button, a row of four pictures chosen in `src/lib/head-tiles.ts`); a test on the built pages keeps them alike. Services opens with the film instead of the pictures, then staggered cards, `Steps`, `Faq` (Sample answers until the client confirms them). A service page: its products, its jobs, the steps and questions, the quote form preset to that service, previous/next service. Work: filters with counts and a grid of `JobCard`s (ink strokes and Quick view under the pointer). Each job has its own page, `/work/<slug>/` (the same head with the job's photos, the facts, quote form preset with the job, More jobs); noindex while the jobs are samples.
- `src/data/brands.json`: the gift brands and their pieces (`/brands/`), not in the admin; their pictures are in `public/gifts/{brands,items}/`, by name.
- `scripts/share-pictures.mjs`: before every build, makes the picture each service, range and brand page shows when its link is shared (`public/img/share/`, not in git).
- `content/`: everything the client can edit (services, jobs, clients, questions, home, settings) and the rules it must meet. `src/data/*.ts` and `src/i18n/compose.ts` turn it into the shapes the components read. Before a build, `scripts/pull-content.mjs` replaces it with the published version when `CONTENT_URL` is set.
- `admin/`: the client admin, a Cloudflare Worker with its own package (`admin/README.md`).
- The jobs in `content/work.json` are Sample placeholders built from the original site's images until the real jobs arrive.
- `src/lib/jobs-gallery.ts`: the pure maths behind the gallery and edges (card and slide poses, slide target and snap, the reader's place through a resize, the eroded-edge shapes), tested in `src/lib/jobs.test.ts`.
- `public/video/intro-*`: our edited film of every service, the Services page's head (`src/components/agency/ServicesHead.tsx`). The second each service comes on screen is in `src/data/intro-film.ts`; change it if the film is recut. `intro-poster-tall.webp` is the middle 864 × 1080 px of `intro-poster.webp`, for phones; make both again together.
- `src/i18n`: the interface's own words and the route table. Contact details are in `content/settings.json`.
- `3d/hero/`: the Blender source of the homepage's scroll story.
- Retired versions (the 3D map journey, the light preview, the motion lab) were removed on 2026-12-23; they are in git history at commit `14af9ad`.

## Rules baked in
- Logical CSS properties only; the car is never mirrored; no per-letter animation, none in Arabic.
- Staging is `noindex` unless `NEXT_PUBLIC_STAGING=false` (set at launch only).
- Smooth scrolling: set what changes with the scroll on the element that moves (`transform`, `translate`, `opacity`), not as a CSS variable on its section, which restyles everything inside for every frame. `src/lib/smooth-scroll.test.ts` checks this and the other causes of lag found so far.
- Reduced motion or no JS: the `motion` class is never set, so content shows in its final form.

## Search engines
- `src/lib/seo.ts` works out titles, descriptions, the sitemap and the structured data from the content, so services added in the admin are covered. The words people search for are in `src/data/search-terms.ts`: change them there if a service is renamed. They set both the page title and the main heading of each service page; the service's own name still shows in the breadcrumb.
- `src/lib/seo-build.test.ts` checks every built page (official address, language twin, unique title, sharing card, indexing).
- Google Analytics 4 loads only with `NEXT_PUBLIC_GA_ID` set, and only after the visitor agrees.
- Launch, in this order: point the domain at the new site; write the real privacy policy (it must mention Google Analytics); set `NEXT_PUBLIC_STAGING=false` and `NEXT_PUBLIC_GA_ID`; add the domain to Google Search Console and submit `/sitemap.xml`.

## Next
- The client's real finished jobs (photos, client, place, service, year) are added in the admin.
- Confirm the placeholder facts: the route claim "fit on site from Sohar to Salalah", and the placeholder copy in the jobs.
- Move hosting to Cloudflare Pages: build command `npm run build`, output `out`, Node from `.nvmrc`, production branch `light-redesign`. `public/_redirects` and `public/_headers` are its settings; `vercel.json` holds the same redirects for Vercel (a test keeps them alike).
- Set up the admin on Cloudflare (`admin/README.md`).

# Agency-grid Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the whole Creative Screens site (EN + AR) from the cream/sepia "light" style to the agency-grid style the client picked, with a rebuilt homepage and the real client list.

**Architecture:** New tokens and one new stylesheet family (`src/styles/agency/`) replace `light.css`. The homepage becomes a new `HomePage` built from small section components in `src/components/agency/`; inner pages keep their components and markup classes (`lpage-head`, `lcrumbs`, `lsteps`, `lfaq`, cards…) and get restyled. New homepage copy lives in a new `home` namespace in `src/i18n/{en,ar}.json`. Motion for the new parts lives in `src/scripts/agency/`, loaded by `motion.js` when `[data-agency]` is on the page.

**Tech Stack:** Next.js 16 static export, React 19, TypeScript, plain CSS, GSAP + ScrollTrigger + Lenis (already installed), `@fontsource-variable/space-grotesk` (new), `node --test` for tests. PyMuPDF (scratch venv, not a project dependency) for cropping logos.

**Spec:** `docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md`

## Global Constraints

- Colours: ground `#f3f4f6`, panel `#ffffff`, ink `#0b0f17`, body `#5b6270`, hairline `rgba(11,15,23,.10)`, lime `#bbd440` — lime is a fill only, never text or thin lines on the light ground.
- Display font Space Grotesk, uppercase, letter-spacing `-0.03em`, hero size `clamp(3rem, 9vw, 9rem)`; body Manrope; labels DM Mono uppercase with `//` prefix; Arabic IBM Plex Sans Arabic.
- No code, images, icons or text from the Agenio template. No line drawings. No AI scene images from the profile PDF.
- Only confirmed numbers: 21 years, 10,000+ customers, 9 services, 26+ brands. Never show `company-stats.ts` placeholders.
- Every new string exists in `en.json` and `ar.json`; Arabic marked for native check in the commit message.
- `prefers-reduced-motion` / no JS: final state shown (counters at final value, ticker still, loader hidden, first tile image visible).
- Static export keeps working (`npm run build`), `npm test` stays green.
- Git: commit on `light-redesign` only, every command as `git -c safe.directory=* …`; never change global git config; never push unless the user asks.

## Review Focus

1. **Arabic / RTL** — headline split around the photo tile, ticker and logo marquee direction, arrows and the comparison columns mirror correctly with no horizontal overflow. → browser check in Task 9.
2. **Narrow phones (360 px)** — giant headlines and long words (`INSTALLATION`, long Arabic words) fit without horizontal scroll. → `overflow` check script in Task 9.
3. **Reduced motion / no JS** — counters render their final value in the server HTML, not `0`. → test `stat markup carries the final value` in Task 4.
4. **Missing media** — a hero tile clip that fails to load leaves its poster image; a client without a logo file shows its name. → tests in Tasks 2 and 4.
5. **Keyboard users** — the logo marquee keeps its pause/play button, FAQ items open with Enter/Space (native `<details>`), focus rings visible on the light and dark panels. → browser check in Task 9.

---

## File structure

| File | Responsibility |
|---|---|
| `src/styles/tokens.css` | new colour/type tokens; old names aliased until Task 8 |
| `src/styles/agency/base.css` | page frame (vertical hairlines, panels, corner squares), type scale, buttons, labels, section heads |
| `src/styles/agency/chrome.css` | top bar, header, mobile menu, footer, sticky CTA, loader |
| `src/styles/agency/home.css` | homepage sections |
| `src/styles/agency/pages.css` | inner-page parts restyled (page head, crumbs, steps, faq, cards, quote form) |
| `src/components/agency/*.tsx` | one component per homepage section + `AgencyPage` root |
| `src/components/HomePage.tsx` | homepage composition (replaces `LightPreview`) |
| `src/data/hero-tiles.ts` | the photo tile's images — the one file the team edits to swap photos |
| `src/data/clients.ts` | the 26 real clients |
| `src/lib/home.ts` | pure helpers: `homeStats`, `formatCount` |
| `src/lib/home.test.ts` | tests for the above + `home` copy parity + tile files |
| `src/scripts/agency/index.js` | loader bars, reveals, count-up, ticker, tile cross-fade |
| `scripts/crop-client-logos.py` | one-off: crops logos from profile page 14 |
| `archive/2026-12-06-light-preview/` | retired `LightPreview.tsx`, `light.css`, homepage-only parts |

---

### Task 1: Tokens, fonts and the agency base

**Files:**
- Modify: `src/styles/tokens.css`, `src/components/HtmlShell.tsx`, `package.json`
- Create: `src/styles/agency/base.css`

**Interfaces:**
- Produces CSS custom properties `--bg --panel --ink --body --line --lime --font-display --font-body --font-mono`; classes `.ag-frame` (page root with the two full-height vertical hairlines and max-width 1320px), `.ag-panel` (white, hairline top/bottom, `::before/::after` 6px ink corner squares), `.ag-panel--dark`, `.ag-label` (mono, `//` prefix via `::before`), `.ag-h1 .ag-h2 .ag-h3`, `.ag-btn` + `.ag-btn--dark` (ink pill, `.ag-btn__chip` lime square with arrow) + `.ag-btn--light`, `.ag-reveal` (initial state only under `.motion`).

- [ ] **Step 1:** `npm i @fontsource-variable/space-grotesk@5` and import `@fontsource-variable/space-grotesk/wght.css` in `HtmlShell.tsx`; import `@/styles/agency/base.css` after `light.css`.
- [ ] **Step 2:** In `tokens.css` add the new tokens with the Global Constraints values; point the old names at them so inner pages don't break mid-way: `--paper,--cream → var(--bg)`, `--white → var(--panel)`, `--navy,--deep,--ink,--sepia,--bp → #0b0f17`, `--grey,--sepia-2 → var(--body)`, `--hairline → var(--line)`, `--ochre,--sea,--peach → var(--panel)`, `--font-display → 'Space Grotesk Variable'`, `--font-script,--font-serif → var(--font-display)`.
- [ ] **Step 3:** Write `base.css` with the classes listed in Interfaces. RTL: use logical properties (`inset-inline-start`, `margin-inline`) throughout.
- [ ] **Step 4:** Run `npm test` → all PASS; `npm run dev -- -p 3002`, open `/` and `/services/` → no console errors, pages render in the new colours (layout may still be the old one).
- [ ] **Step 5:** Commit `Agency tokens, Space Grotesk and the base frame`.

### Task 2: The real client list

**Files:**
- Create: `scripts/crop-client-logos.py`, `public/clients/*.png` (26)
- Modify: `src/data/clients.ts`, `src/lib/clients.test.ts`

**Interfaces:**
- Produces: `clients: Client[]` (existing interface, unchanged) with 26 entries, no `sample`, `logo: '/clients/<slug>.png'`.

- [ ] **Step 1: Write the failing test** in `clients.test.ts`:

```ts
test('the real client list: 26 clients, none sample, every one with a logo file', () => {
  assert.equal(clients.length, 26);
  for (const c of clients) {
    assert.ok(!c.sample, `${c.slug} is not a sample`);
    assert.ok(c.logo && fs.existsSync(path.join('public', c.logo)), `${c.slug}: logo file`);
  }
});
```

- [ ] **Step 2:** `npm test` → FAIL (`10 !== 26`).
- [ ] **Step 3:** Write `scripts/crop-client-logos.py <pdf> <outdir>`: render page 14 (index 13) at 300 dpi, crop each logo by a hard-coded `(slug, x0, y0, x1, y1)` list measured in PDF points from that render, trim near-white margins, pad 8%, scale to 400 px wide, save PNG with white turned transparent (threshold ≥ 245 on all channels). Run with the scratch venv:
  `C:/Users/raguc/AppData/Local/Temp/claude/s/692911919365/scratchpad/pdfenv/Scripts/python scripts/crop-client-logos.py "C:/Users/raguc/Downloads/Creative_Screens_Company_Profile.pdf" public/clients` (recreate the venv with `pip install pymupdf` if it's gone). Look at every output PNG; re-measure any that is clipped.
- [ ] **Step 4:** Replace the placeholder array in `clients.ts` with the 26 entries in the profile's order. Slugs and names (EN / AR): `lulu` LuLu / لولو · `slb` SLB / إس إل بي · `abq` abq / إيه بي كيو · `mhd-acere` MHD ACERE / إم إتش دي أسير · `muc` Majan University College / كلية مجان الجامعية · `saud-bahwan` Saud Bahwan Group / مجموعة سعود بهوان · `avice` Avice / أفيس · `ambition-unlimited` Ambition Unlimited / طموح بلا حدود · `fifty-five-coffee` Fifty Five Coffee / فيفتي فايف كوفي · `middle-east-college` Middle East College / كلية الشرق الأوسط · `isg` Indian School Al Ghubra / المدرسة الهندية بالغبرة · `petrogas` Petrogas E&P / بتروغاز · `lt` L&T / إل آند تي · `omanoil` Omanoil / نفط عمان · `gulf` Gulf / غلف · `renaissance` Renaissance / النهضة · `alsi` ALSI / ألسي · `tecs` TECS Technical Supplies / تكس للتجهيزات الفنية · `omaleen` Omaleen / أومالين · `thermotech` Thermotech / ثيرموتيك · `client-diamond` (name EN "Client" / AR "عميل", comment `// unnamed logo — ask the client`) · `asoud` A'Soud Global School / مدرسة السعد العالمية · `asharqiyah` A'Sharqiyah University / جامعة الشرقية · `moh` Ministry of Housing / وزارة الإسكان · `maple-bear` Maple Bear Canadian School / مدرسة مابل بير الكندية · `biscoff` Lotus Biscoff / لوتس بسكوف. Update the header comment (real list from the 2026 company profile).
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `The real client list: 26 logos from the company profile` (note: Arabic names to check).

### Task 3: Chrome — top bar, header, footer, sticky CTA

**Files:**
- Create: `src/components/agency/TopBar.tsx`, `src/styles/agency/chrome.css`
- Modify: `src/components/Shell.tsx`, `Header.tsx`, `Header.css`, `Footer.tsx`, `Footer.css`, `StickyCta.css`, `src/i18n/en.json`, `ar.json`

**Interfaces:**
- Consumes: Task 1 classes.
- Produces: `TopBar({ locale }: { locale: Locale })`; i18n `home.topBar: string` with one `{…}` highlight (rendered with the existing `hl()` as `<mark>`). EN: `"21 years of excellence · {Now booking} December jobs"`.

- [ ] **Step 1:** Add `home.topBar` (EN + AR). Render `<TopBar>` above `<Header>` in `Shell` (all pages).
- [ ] **Step 2:** Header: keep markup and behaviour hooks (`data-menu-toggle`, `data-services-open`, `data-lang-switch`); add Home to `nav`; change the quote link to `ag-btn ag-btn--dark` with the lime chip. Restyle in `chrome.css`: white bar, hairline bottom, logo start, nav centre, actions end; mobile ≤ 900 px: logo + quote pill + menu button, full-screen white panel.
- [ ] **Step 3:** Footer: remove `<Erode>`; dark ink panel (`ag-panel--dark`), giant wordmark, nav column (Home, About, Services, Work, Contact, Privacy), the existing contact `<dl>`, socials (still hidden when empty), © line, back-to-top link `#main`. Drop the "Staging build" line only if `!isStaging`.
- [ ] **Step 4:** Sticky CTA: small dark pill, lime chip.
- [ ] **Step 5:** Browser: `/`, `/services/`, `/ar/` at 1280 and 375 wide → header/footer in the new style, menu opens and closes, language switch works, no console errors.
- [ ] **Step 6:** Commit `Agency chrome: top bar, header, footer, sticky button`.

### Task 4: Homepage data, helpers and copy

**Files:**
- Create: `src/data/hero-tiles.ts`, `src/lib/home.ts`, `src/lib/home.test.ts`
- Modify: `src/i18n/en.json`, `ar.json`

**Interfaces:**
- Produces:
  - `interface HeroTile { src: string; video?: string; alt: { en: string; ar: string } }`, `heroTiles: HeroTile[]` (3–5 entries from `public/services/*.webp`, `public/img/*.jpg`, `public/video/workshop-720.mp4` with `hero-light-poster.webp` as its still).
  - `homeStats(servicesCount: number, clientsCount: number): { value: number; suffix: '' | '+'; key: 'years' | 'customers' | 'services' | 'brands' }[]` → `[21,'',years] [10000,'+',customers] [servicesCount,'',services] [clientsCount,'+',brands]`.
  - `formatCount(n: number, locale: Locale): string` → grouped digits, Latin numerals in both locales (`10,000`).
  - i18n `home`: `hero { before, after, sub, quote, services }`, `trusted`, `about { label, statement }`, `stats { years, customers, services, brands }`, `vm { label }`, `servicesLabel, servicesTitle`, `workLabel, workTitle`, `coverageLabel`, `processLabel, processTitle`, `compare { label, title, them, us, rows: [{ them, us }] ×6 }`, `faqLabel`, `contact { label, line1, line2, phone, email, whatsapp, address }`, `tileAlt` not needed (in data). Hero EN: before `"WE MAKE"`, after `"BRANDS SEEN"`. Statement from `pages.about.intro[0]`'s voice. Compare rows from spec §11 (factual).

- [ ] **Step 1: Write the failing tests** in `home.test.ts`:

```ts
test('home stats are the four confirmed numbers', () => {
  assert.deepEqual(homeStats(9, 26).map((s) => [s.key, s.value, s.suffix]),
    [['years', 21, ''], ['customers', 10000, '+'], ['services', 9, ''], ['brands', 26, '+']]);
});
test('counts are grouped with Latin digits in both languages', () => {
  assert.equal(formatCount(10000, 'en'), '10,000');
  assert.equal(formatCount(10000, 'ar'), '10,000');
});
test('every hero tile image (and clip) exists', () => { /* fs.existsSync(path.join('public', t.src)) and t.video */ });
test('the home copy has the same shape in both languages, nothing empty, nothing untranslated', () => {
  /* walk en.home and ar.home together: same keys, same array lengths, every leaf a non-empty string, en leaf !== ar leaf */
});
```

- [ ] **Step 2:** `npm test` → FAIL (module not found).
- [ ] **Step 3:** Implement `home.ts`, `hero-tiles.ts`, add the `home` namespace to both JSON files.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Homepage copy, stats and hero tile list`.

### Task 5: Homepage sections

**Files:**
- Create in `src/components/agency/`: `AgencyPage.tsx`, `Hero.tsx`, `TrustedBy.tsx`, `AboutNumbers.tsx`, `VisionMission.tsx`, `ServiceCards.tsx`, `WorkPanels.tsx`, `Coverage.tsx`, `Process.tsx`, `Ticker.tsx`, `Compare.tsx`, `Contact.tsx`; `src/components/HomePage.tsx`; `src/styles/agency/home.css`
- Modify: `src/app/(en)/page.tsx`, `src/app/ar/page.tsx`, `src/app/(en)/preview/page.tsx`, `src/app/ar/preview/page.tsx`, `HtmlShell.tsx` (import `home.css`)

**Interfaces:**
- Consumes: Task 2 `clients`, Task 4 `heroTiles`, `homeStats`, `formatCount`, `messages(locale).home`; existing `messages(locale).pages.about.{vision,mission,values}`, `messages(locale).services.items`, `subCategories`, `serviceCover`, `jobs`, `messages(locale).sub.{steps,faq,faqSample}`, `Faq` from `light/parts`, `QuoteForm`, `site`.
- Produces: `HomePage({ locale, routeKey = 'home' }: { locale: Locale; routeKey?: 'home' | 'preview' })`; `AgencyPage({ locale, children })` renders `<div className="ag-frame" data-agency data-light>` (keeps `data-light` so the existing dialogs/lightbox for jobs still work) + `ServicesMenu`; every section component takes `{ locale: Locale }`; `ServiceCards` also takes `{ headingLevel?: 'h2' | 'h1' }` for reuse on `/services/`.

Section contract (markup hooks the motion code in Task 6 uses):
- Hero: `<h1>` = `before` + tile + `after`; tile `<figure data-tiles>` with every `heroTiles` entry as `<img>` (first one `fetchPriority="high"`, others `loading="lazy"`) and an optional `<video muted loop playsInline preload="none" poster=… data-src=…>`; lime pixel blocks are empty `<i>` squares, `aria-hidden`.
- Counters: `<b data-count="10000">10,000</b>` — **final value in the server HTML**.
- Ticker: two `<ul data-ticker data-dir="1|-1">` of `pages.about.values[].h`, list duplicated once with the copy `aria-hidden`.
- Logo marquee: reuse `beltRow` + `ClientsToggle` (pause/play) from the existing `Clients` component; logos greyscale, colour on hover/focus; a client without `logo` shows its name.
- FAQ: reuse `Faq` (native `<details>`, keeps its Sample tag); restyle only.
- Contact: giant `line1 / line2`, contact list from `site`, `QuoteSection`'s form part (`QuoteForm`) on the right; keep `id="quote"`.

- [ ] **Step 1: Write the failing test** `src/lib/home-build.test.ts` (node can't load the TSX/`@/` components directly, so it checks the static build): skip when `out/index.html` is missing; otherwise read `out/index.html` and `out/ar/index.html` and assert each contains `data-count="10000">10,000<`, contains `data-agency`, contains `id="quote"`, contains `/clients/lulu.png`, and does not contain `1,200`.
- [ ] **Step 2:** `npm run build && npm test` → FAIL (old homepage has no `data-agency`).
- [ ] **Step 3:** Build the components and `HomePage` in the spec's order (hero, trusted, about+numbers, vision/mission+values, services, workshop film — reuse `WorkshopFilm` markup restyled, work panels, coverage — reuse the route data/maths from `LightPreview` moved into `src/lib/oman-route.ts`, process, ticker, compare, FAQ, contact). Point both locale homepages and both `/preview` pages at `HomePage`. Write `home.css` for every section, mobile-first, logical properties for RTL.
- [ ] **Step 4:** `npm run build && npm test` → PASS. (Process uses the existing `sub.steps` — 4 steps that already have descriptions in both languages — instead of the bare 5-step `process` list.)
- [ ] **Step 5:** Browser at 1280 and 375, EN and AR: every section present in order, nothing overflowing, no console errors.
- [ ] **Step 6:** Commit `The agency homepage`.

### Task 6: Motion and loader

**Files:**
- Create: `src/scripts/agency/index.js`
- Modify: `src/scripts/motion.js`, `src/components/HomePage.tsx`, `src/styles/agency/chrome.css`

**Interfaces:**
- Consumes: Task 5 hooks (`data-agency`, `data-tiles`, `data-count`, `data-ticker`, `.ag-reveal`), `formatCount` logic (inline a copy in JS or import `src/lib/home.ts` as `light/index.js` already imports `.ts`).
- Produces: `initAgency({ gsap, ScrollTrigger, lenis }): () => void`, called from `motion.js` when `document.querySelector('[data-agency]')`; the old `scripts/light` init only runs when `[data-light]` exists **and** `[data-agency]` doesn't, except `dialogs.js` which keeps running for the jobs lightbox.

- [ ] **Step 1:** Loader: first visit only (same `localStorage` key pattern, new key `cs-agency-loader`), 6 full-height ink bars that slide up one after another with a lime bar last; max 1.6 s; hidden under reduced motion and on return visits via the existing pre-paint inline script.
- [ ] **Step 2:** Reveals (headline lines rise, panels fade up), count-up from 0 to `data-count` when scrolled into view (only under `.motion`), ticker rows moving in `data-dir` direction (reversed for `dir=rtl`), pausing when off-screen; hero tile cross-fades every 4 s, the clip plays only while visible.
- [ ] **Step 3:** Browser: scroll the whole homepage EN and AR → counters land on 21 / 10,000 / 9 / 26, ticker moves both ways, tile changes picture, no console errors. Emulate reduced motion (`resize_window`/DevTools) → static final state.
- [ ] **Step 4:** Commit `Homepage motion and the bar loader`.

### Task 7: Inner pages

**Files:**
- Create: `src/styles/agency/pages.css`
- Modify: `src/components/ServicesPage.tsx` (use `ServiceCards headingLevel="h2"` under its `PageHead`), `AboutPage.tsx` (add numbers + `TrustedBy`), `light/parts.tsx` (`Fan` → straight stack: drop the tilt variables), `QuoteSection.tsx`/`QuoteForm.css` restyle, `HtmlShell.tsx` (import `pages.css`)

**Interfaces:**
- Consumes: Task 1 classes, Task 5 `ServiceCards`, `AboutNumbers`, `TrustedBy`.

- [ ] **Step 1:** In `pages.css`, restyle the shared parts used by inner pages: `.lpage-head` (white panel, mono crumb label, `ag-h1` sized title, lead, dark pill CTA, photo stack as rounded tiles), `.lcrumbs`, `.lsteps` (cards `//01`), `.lfaq` (accordion rows with +/−), listing cards (`JobCard`, range/product cards: white, hairline, rounded 16px, no ink strokes — hide `Ink` svg), `.lsample` tag, quote form fields (white, hairline, ink focus ring).
- [ ] **Step 2:** Walk every page type at 1280 and 375, EN and AR: `/services/`, `/services/signage/`, a range page, `/work/`, a job page, `/about/`, `/privacy/` → new style, no leftover cream/sepia, no torn edges, no console errors. Fix what's off.
- [ ] **Step 3:** Commit `Inner pages in the agency style`.

### Task 8: Retire the old light style

**Files:**
- Move: `src/components/LightPreview.tsx`, `src/styles/light.css`, homepage-only parts (`Erode`, `Giant`, `Kicker`, `ServicesPinned`, `ClosingPanel`, `Ink`) → `archive/2026-12-06-light-preview/`
- Modify: `HtmlShell.tsx` (drop `light.css`, Unbounded, Anton, Instrument Serif, Yellowtail, Aref Ruqaa imports if unused), `tokens.css` (delete the aliases), `package.json` (remove the unused font packages), `src/scripts/light/index.js` (drop code for removed parts)

- [ ] **Step 1:** Move the retired files; anything still imported by an inner page stays (grep `from './light/parts'` / class names first). Any style an inner page still needs moves from `light.css` into `pages.css` before deletion.
- [ ] **Step 2:** `grep -rn "Unbounded\|Yellowtail\|Instrument Serif\|Anton\|--cream\|--sepia\|--ochre" src` → no hits outside `/lab`.
- [ ] **Step 3:** `npm test` → PASS; `npm run build` → succeeds, size report no larger than before.
- [ ] **Step 4:** Commit `Retire the light style (archived)`.

### Task 9: Verification

- [ ] **Step 1:** `npm test` and `npm run build` → both pass; report output.
- [ ] **Step 2:** Serve `out/` (`diorama-static` launch config) and check `/`, `/ar/`, every inner page type, at 1280×800, 768×1024 and 360×740: run in the page `document.documentElement.scrollWidth > innerWidth` → `false` everywhere.
- [ ] **Step 3:** Review Focus walk-through: RTL mirroring; reduced motion; keyboard (Tab through header, marquee pause, FAQ, form; focus visible on light and dark panels); break a tile clip URL in DevTools → poster stays.
- [ ] **Step 4:** Screenshots of homepage desktop + mobile, EN + AR, for the user.
- [ ] **Step 5:** Final commit if anything was fixed.

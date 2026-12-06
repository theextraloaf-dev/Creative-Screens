# Agency-grid restyle — design

Date: 2026-12-06 · Branch: `light-redesign` · Status: awaiting approval

## Why

The client has seen the Agenio agency template
(https://wpriverthemes.com/HTML/agenio/) and wants the Creative Screens site to
look and feel like it. This is not a side version: the whole site moves to this
style, homepage first, then every inner page, in English and Arabic. The
current cream/sepia "light" design is retired; git on `light-redesign` is the
way back if the client changes their mind.

## Goals

- The site reads at a glance as "that agency style": cool grey ground, white
  panels separated by thin grid lines with small square corner markers, huge
  tight grotesk headlines, near-black ink, lime as the accent fill, pill
  buttons, numbered cards, count-up numbers, a word ticker, an FAQ accordion
  and a big closing contact block.
- Every section is filled with **real Creative Screens content**: the site's
  existing services, media, process and contact data, plus the company profile
  PDF (`C:\Users\raguc\Downloads\Creative_Screens_Company_Profile.pdf`, 15
  pages): About text, Vision, Mission, 7 Core Values, and the 26-logo client
  page.
- The real client list replaces the 10 placeholder clients.
- One consistent style across all public pages, both languages, desktop and
  mobile.

## Non-goals

- Pricing plans, team, awards and testimonials sections. Print and signage are
  quoted per job, and there is no real team, award or review content. They can
  be added later when the client sends real material.
- New jobs. The jobs gallery keeps its current sample entries (still marked
  SAMPLE) until real jobs arrive.
- Changing how the quote form works (it still builds a WhatsApp message).
- The `/lab` and `/preview` routes: internal; left as they are (they may look
  off after the token change — acceptable).

## Anti-goals (would make it a failure even if it "works")

- Copying Agenio itself: no code, images, icons, illustrations or text lifted
  from the template. We build an original version of its layout ideas.
- Invented facts: no made-up reviews, awards, team members or unconfirmed
  numbers shown as fact.
- Line drawings / illustrated scenes (standing rule: real photos, footage and
  catalogue pieces only). The profile PDF's scene images are AI-style brand
  renders, not real photos, so they are **not** used.
- Lime used as text or thin lines on the light ground (fails contrast). Lime is
  a fill, with ink text on it.
- A slower site: no new heavy libraries; keep the static export and the
  current loading budget.

## Constraints

- Next.js 16 static export (`output: 'export'`), React 19, GSAP + Lenis already
  in the project; fonts self-hosted via `@fontsource`.
- English at `/`, Arabic at `/ar/` (RTL), both from `src/i18n/{en,ar}.json`.
  All new copy needs both languages; Arabic is drafted by us and flagged for a
  native check.
- `prefers-reduced-motion` turns off count-up, ticker motion, reveals and the
  loader animation.
- Existing tests (`npm test`) must keep passing; tests that assume placeholder
  clients get updated to the real list.
- Commit to `light-redesign` only. The repo needs
  `git -c safe.directory=*` on this machine (ownership mismatch on the F:
  drive); we don't change global git config.

## Approaches considered

1. **Restyle in place** — new tokens, fonts, header/footer and a rebuilt
   homepage, then inner pages restyled to match. Whole site in one style;
   inner pages look half-converted while work is in progress. **Chosen** by the
   user.
2. **Build beside first** at `/alt`, switch over after client approval. Safer
   for a client preview, but two styles live side by side and the switch is an
   extra step. Not chosen.
3. Token swap only (colours/fonts, keep current layouts). Quick, but doesn't
   look like the reference. Dropped.

## Visual system (decided)

- **Colour:** ground `#f3f4f6` (cool grey); panels `#ffffff`; ink `#0b0f17`
  (headlines, dark buttons, dark panels); body text `#5b6270`; hairlines
  `rgba(11,15,23,.10)`; lime `#bbd440` (the logo lime) as fill only. Dark panels
  (ink background, white text, lime accents) are allowed for contrast moments —
  the client's own brand profile is navy + lime, so a dark closing block fits.
- **Type:** display `Space Grotesk` (variable, `@fontsource-variable/space-grotesk`),
  uppercase, tight tracking (-0.03em), very large (hero ~clamp(3rem, 9vw, 9rem)).
  Body `Manrope` (already installed). Small labels in `DM Mono` uppercase with a
  `//` prefix (e.g. `//01`). Retire Unbounded, Anton, Instrument Serif,
  Yellowtail on public pages. Arabic keeps IBM Plex Sans Arabic.
- **Layout:** centred content column (max ~1320px) framed by vertical hairlines
  running the full page height; sections are panels separated by horizontal
  hairlines; small 6px ink squares at panel corners. Generous whitespace.
- **Buttons:** pill, two kinds — dark (ink, white text, small lime square chip
  with an arrow on the left) and light (white, ink text, hairline border).
- **Motion:** headline word reveals on scroll, count-up numbers, two-row word
  ticker running in opposite directions, accordion open/close, a loader made of
  vertical ink bars that wipe away. All via the existing GSAP/Lenis setup.

## Copy source (decided)

Reuse the site's existing English and Arabic copy wherever it already exists
(`pages.about.intro`, `vision`, `mission`, the 7 `values`, `process`, `why`,
service lines, quote form). It was deliberately rewritten into a warmer voice
(commit 3fcf7f4) and already matches the profile's facts. The profile PDF is a
fact source only — it has no text layer, so nothing is transcribed from it
except the client names. New copy (hero, comparison rows, FAQ, top bar) is
written in that same voice, EN + AR, Arabic flagged for a native check.
*(builder's call, recorded here)*

## Site chrome

- **Top bar:** thin ink strip above the header: "21 YEARS OF EXCELLENCE ·
  NOW BOOKING DECEMBER JOBS" style line with a lime highlight on the key words;
  content from i18n. *(builder: exact wording, keep it factual)*
- **Header:** white bar with hairline border, logo left, nav centre (Home,
  About, Services, Work, Contact), dark pill "Get a quote" right, language
  switch. Mobile: logo + quote pill + menu button opening a full-screen white
  menu.
- **Footer:** dark ink panel: big wordmark, nav links, contact details from
  `site.ts`, socials (still blank → hidden), © line, back-to-top button.
- **Sticky CTA / WhatsApp:** keep, restyled as a small dark pill.

## Homepage (in order)

1. **Hero** — giant two-part headline split around a central rounded **photo
   tile**, e.g. `WE MAKE [photo] BRANDS SEEN` (builder: final wording, keep
   short). The tile shows the site's own real images (existing photos in
   `public/services/`, `public/img/` and the workshop footage), slowly
   cross-fading between a few of them, with a muted looping clip allowed. The
   list of tile images lives in one small data file so the team can swap in
   new real photos later without touching the component (decided by the user,
   2026-12-06: "we will add more real stuff and change them later"). Decorative lime pixel-blocks in a
   corner (simple CSS squares, not an illustration). One-line sub from the
   profile ("Corporate gifts & advertising — print, signage, LED screens and
   exhibitions, made in Muscat"). Buttons: dark "Get a quote", light "Our
   services".
2. **Trusted by** — label + marquee of the 26 real client logos (greyscale at
   rest, colour on hover).
3. **About + numbers** — profile About paragraph as a big statement line;
   four count-up stats beside a black-and-white workshop photo or the workshop
   film still. Stats are only confirmed ones: **21** years, **10,000+** happy
   customers (client-confirmed fact, already on the site — commits 134cea0,
   3fcf7f4), **9** services, **26+** brands on the client list. Placeholder
   numbers from `company-stats.ts` (1,200 projects etc.) are **not** shown.
   The Across Oman section keeps its existing 10,000+ counter and road-km
   counter.
4. **Vision & Mission** — two-column panel from the profile, plus the 7 Core
   Values as a small list.
5. **Services** — "What we make" heading, the 9 services as large numbered
   cards (`01`…`09`, big faded numeral, title, 3–4 sub-categories from
   `sub-categories.ts` as a lime-ruled list, cover photo where one exists),
   each linking to its category page.
6. **Workshop film** — existing real footage, framed as a wide panel.
7. **Selected work** — the existing jobs gallery data, restyled as case-study
   panels (photo left, title, client/place/service, "See the job"). Still
   marked SAMPLE.
8. **Across Oman** — the coverage section: six towns, road-km counter, short
   copy, restyled as a grid panel (keep the existing route data; drop the old
   torn/sea styling).
9. **Process** — "How an order works": the existing 5 steps as `//01`…`//05`
   cards with one-line descriptions (builder writes the descriptions from what
   the site already says about each step), plus a "Get a quote" button.
10. **Ticker** — two rows of the core values (INTEGRITY · RELIABILITY ·
    QUALITY · INNOVATION · GROWTH · SUSTAINABILITY · CUSTOMER SATISFACTION),
    opposite directions.
11. **Why choose us** — two-column comparison: "Several suppliers" vs
    "Creative Screens", ~6 rows built from the existing "why" copy (one team,
    one quote, design-to-installation, own crews across Oman, 21 years, made in
    Muscat). Factual only.
12. **FAQ** — accordion, ~6 questions (areas covered, what we make, how quotes
    work, mock-ups before printing, installation, turnaround). Answers drafted
    from known facts; anything not confirmed (e.g. turnaround times) is phrased
    without numbers. Marked in code as "client to check".
13. **Contact** — giant "LET'S START YOUR PROJECT" headline; left column phone,
    email, WhatsApp, address (from `site.ts`); right column the existing quote
    form restyled.

The current homepage components (`LightPreview`, `light/parts` pieces like
`Erode`, `Giant`, `ServicesPinned`, ink strokes, torn edges, flood sections)
and `light.css` move to `archive/2026-12-06-light-preview/` once the new
homepage replaces them.

## Inner pages

Restyled with the same tokens, chrome and a shared **page hero** pattern
(breadcrumb label in mono, giant grotesk title, one-line intro, optional photo
tile), then content in grid panels:

- `/services/` — the 9 numbered service cards (same component as homepage).
- `/services/[category]/` — category hero + sub-category/range grid in white
  cards.
- Range and product pages — product grid cards, white on grey.
- `/work/` and `/work/[slug]/` — case-study panels / job detail.
- `/about/` — profile About, Vision, Mission, Core Values, numbers, clients.
- `/privacy/` — plain text column.
- Quote section on pages that have it uses the homepage Contact block.

Arabic versions of all the above, mirrored for RTL (grid lines, arrows,
marquee direction).

## Client logos

Crop each of the 26 logos from page 14 of the profile (embedded page image is
3508×2480) into individual transparent-or-white PNGs (~400px wide) in
`public/clients/`, and replace the placeholders in `src/data/clients.ts` with
real entries (English name, Arabic name where the logo shows one, logo path).
Names as read from the logos: LuLu, SLB, abq, MHD ACERE, MUC (Majan
University College), Saud Bahwan Group, Avice, Ambition Unlimited (green
emblem, Arabic "طموح بلا حدود"), Fifty Five Coffee, Middle East College,
Indian School Al Ghubra,
Petrogas E&P, L&T, Omanoil, Gulf, Renaissance, ALSI, TECS Technical Supplies,
Omaleen, Thermotech, (green/navy diamond mark with no name — shown in the
marquee with a neutral alt text until the client names it), A'Soud Global
School, A'Sharqiyah University, Ministry of Housing, MapleBear Canadian School,
Lotus Biscoff.

## Left to the builder

Exact copy wording (within the facts above), breakpoints, component
boundaries, animation timings, which existing photos go where, and how to
structure the CSS (one new stylesheet replacing `light.css` is expected).

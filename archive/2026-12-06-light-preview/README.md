# The light style (archived 2026-12-06)

The cream/ochre "light" homepage (`/preview/`, LightPreview.tsx) and its stylesheet, motion code (WebGL paper ground,
pinned services list, pinned jobs gallery, postcard hero, route loader) and homepage-only parts, retired when the whole
site moved to the agency-grid style (docs/superpowers/specs/2026-12-06-agency-grid-restyle-design.md).

Still live in `src/`: the inner pages' shared parts (`src/components/light/parts.tsx`, now rendering agency markup),
the job lightbox and Services menu (`src/scripts/light/dialogs.js`, `lightbox.js`, `menu.js`), and the helpers in
`src/lib/jobs-gallery.ts` (kept with their tests).

Not built: `archive/` is excluded from tsconfig.

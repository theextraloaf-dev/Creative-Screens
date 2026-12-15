import type { ServiceSlug } from './jobs';

/* The hero intro film's beats (public/video/intro-*.mp4, cut in DaVinci Resolve, timeline "Hero Intro v5"): the
   second each line of work comes on screen, labelled with that service's name. The film is 25 fps, so every time
   is a cut frame / 25. The last beat ends where the logo card starts; the label is hidden from then on. v5 opens on
   the paper-stock still instead of the stock printer shot and adds the key-image stills for flags, event setup,
   awards and the gift set (intro-edit/tools/make_stills.py). */
export const introBeats: { at: number; service: ServiceSlug }[] = [
  { at: 0, service: 'print-stationery' }, // card stock at the press, vinyl roll
  { at: 1.92, service: 'graphics' }, // car wrap, outdoor mural, wall graphics
  { at: 5.72, service: 'signage' }, // 3D letters
  { at: 7.32, service: 'flags-banners' }, // feather flags on the beach (the site's key image)
  { at: 8.12, service: 'exhibitions-events' }, // exhibition stand build
  { at: 10.76, service: 'event-setup' }, // a dressed event hall: stage, lit backdrop, set tables (the site's key image)
  { at: 11.56, service: 'led-screens' }, // LED install, building screen, event stage
  { at: 13.8, service: 'acrylic-awards' }, // the laser cutter at work (the site's key image)
  { at: 14.6, service: 'gifts-apparel' }, // the gift set (the site's gifts key image), then the team in branded shirts
];
export const introLogoAt = 16.68;

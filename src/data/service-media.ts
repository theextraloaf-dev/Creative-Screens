/* Real footage and visuals per service, shown in each service page's fan (src/components/CategoryPage.tsx).
   Clips are short muted loops cut from the client's own job videos (4:5, 400x500); `still` is the first frame shown
   before the clip plays (and instead of it with reduced motion). `tag: 'render'` marks a design visual, not a photo
   of finished work. The LED promo and the branded posters were left out on purpose (AI scenes; concept brands). */
export interface ServiceMedia { still: string; video?: string; tag?: 'render' }

export const serviceMedia: Record<string, ServiceMedia[]> = {
  'print-stationery': [{ still: '/video/svc/print-stationery.webp', video: '/video/svc/print-stationery.mp4' }],
  signage: [{ still: '/video/svc/signage.webp', video: '/video/svc/signage.mp4' }],
  graphics: [{ still: '/video/svc/graphics.webp', video: '/video/svc/graphics.mp4' }],
  'exhibitions-events': [{ still: '/video/svc/exhibitions-events.webp', video: '/video/svc/exhibitions-events.mp4', tag: 'render' }],
  'flags-banners': [{ still: '/services/roll-banner.webp' }],
};

/* Each service's key image, wherever a service is shown whole: the home services list, the Services page cards, the
   first picture of a service page's fan, and a range with no product photos yet. One scene that says what the trade
   is, never a lone catalogue piece. In order of preference: the team's own footage (800x1000 stills cut from the job
   clips and the intro film, intro-edit/renders/hero-intro-v4-base.mp4); a free stock photo already cleared for a range
   (src/data/range-photos.ts, docs/stock-photo-shortlist.md); or, for gifts, a flat-lay composed from the catalogue
   pieces we sell (public/gifts). Never a drawing. `twin`: a frame of the service's own clip above, so the fan shows
   the clip and not the still as well. */
export interface ServiceCover {
  src: string;
  look: 'photo' | 'object';
  /** a design visual, not a photo of finished work (labelled in a fan) */
  render?: boolean;
  twin?: boolean;
}
export const serviceCover: Record<string, ServiceCover> = {
  'gifts-apparel': { src: '/services/cover-gifts-set.webp', look: 'photo' },
  graphics: { src: '/services/cover-graphics.webp', look: 'photo', twin: true },
  'print-stationery': { src: '/services/cover-print-stationery-paper.webp', look: 'photo' },
  signage: { src: '/services/cover-signage.webp', look: 'photo', twin: true },
  'flags-banners': { src: '/subcategories/flags-banners/teardrop-flags.webp', look: 'photo' },
  'exhibitions-events': { src: '/services/cover-exhibition-booth.webp', look: 'photo', render: true },
  'event-setup': { src: '/subcategories/event-setup/fabric-backdrops.webp', look: 'photo' },
  'led-screens': { src: '/services/cover-led-fitting.webp', look: 'photo' },
  'acrylic-awards': { src: '/subcategories/acrylic-awards/acrylic-plaques.webp', look: 'photo' },
};

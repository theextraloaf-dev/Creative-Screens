/* The pictures in the homepage hero's photo tile, in the order they cross-fade. The one file to edit when the team
   has new real photos: add a file under public/ and a line here (a muted clip may ride on any picture, which then
   serves as its still). Real work only: no renders, no stock, no drawings. Checked by src/lib/home.test.ts. */
export interface HeroTile {
  src: string;
  /** a short muted loop played over the picture while the tile shows it */
  video?: string;
  alt: { en: string; ar: string };
}

export const heroTiles: HeroTile[] = [
  {
    src: '/services/cover-signage.webp',
    video: '/video/svc/signage.mp4',
    alt: { en: 'Our installer fitting 3D letters to a wall', ar: 'فنّي التركيب لدينا يثبّت حروفًا بارزة على جدار' },
  },
  {
    src: '/services/cover-graphics.webp',
    alt: { en: 'Vinyl graphics going onto a car door', ar: 'تركيب ملصقات الفينيل على باب سيارة' },
  },
  {
    src: '/services/printer-banner.webp',
    alt: { en: 'A banner coming off our wide-format printer', ar: 'لافتة تخرج من طابعتنا كبيرة الحجم' },
  },
  {
    src: '/services/led-building.webp',
    alt: { en: 'An LED screen wall lit up at night', ar: 'جدار شاشات LED مضاء ليلًا' },
  },
];

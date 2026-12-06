/* The main clients we have worked with, for the rolling logo row (src/components/light/Clients.tsx and the
   homepage's "Trusted by" row). The real list from the client's 2026 company profile (page 14, "Our clients"),
   in the profile's order. Logos were cropped from that page by scripts/crop-client-logos.py into public/clients/.
   Arabic names are our drafts where the logo shows none: to be checked by a native speaker. */
export interface Client {
  slug: string;
  name: { en: string; ar: string };
  /** path under public/, e.g. '/clients/lulu.webp'; without it the row shows the name */
  logo?: string;
  sample?: true;
}

const c = (slug: string, en: string, ar: string): Client => ({ slug, name: { en, ar }, logo: `/clients/${slug}.webp` });

export const clients: Client[] = [
  c('lulu', 'LuLu', 'لولو'),
  c('slb', 'SLB', 'إس إل بي'),
  c('abq', 'abq', 'إيه بي كيو'),
  c('mhd-acere', 'MHD ACERE', 'إم إتش دي أسير'),
  c('muc', 'Majan University College', 'كلية مجان الجامعية'),
  c('saud-bahwan', 'Saud Bahwan Group', 'مجموعة سعود بهوان'),
  c('avice', 'Avice', 'أفيس'),
  c('ambition-unlimited', 'Ambition Unlimited', 'طموح بلا حدود'),
  c('fifty-five-coffee', 'Fifty Five Coffee', 'فيفتي فايف كوفي'),
  c('middle-east-college', 'Middle East College', 'كلية الشرق الأوسط'),
  c('isg', 'Indian School Al Ghubra', 'المدرسة الهندية بالغبرة'),
  c('petrogas', 'Petrogas E&P', 'بتروغاز'),
  c('lt', 'L&T', 'إل آند تي'),
  c('omanoil', 'Omanoil', 'نفط عمان'),
  c('gulf', 'Gulf', 'غلف'),
  c('renaissance', 'Renaissance', 'النهضة'),
  c('alsi', 'ALSI', 'ألسي'),
  c('tecs', 'TECS Technical Supplies', 'تكس للتجهيزات الفنية'),
  c('omaleen', 'Omaleen', 'أومالين'),
  c('thermotech', 'Thermotech', 'ثيرموتيك'),
  c('client-diamond', 'Client', 'عميل'), // the profile shows this logo with no name: ask the client whose it is
  c('asoud', "A'Soud Global School", 'مدرسة السعد العالمية'),
  c('asharqiyah', "A'Sharqiyah University", 'جامعة الشرقية'),
  c('moh', 'Ministry of Housing', 'وزارة الإسكان'),
  c('maple-bear', 'Maple Bear Canadian School', 'مدرسة مابل بير الكندية'),
  c('biscoff', 'Lotus Biscoff', 'لوتس بسكوف'),
];

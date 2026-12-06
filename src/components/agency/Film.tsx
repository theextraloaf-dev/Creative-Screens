import { messages, type Locale } from '@/i18n';
import { SectionHead } from './AgencyPage';

/* Made in our workshop: the client's own job footage cut into one film (three vertical panels on wide screens, the
   vertical cut on portrait phones), muted and looped only while on screen; the still with reduced motion. */
export function Film({ locale, id = 'film' }: { locale: Locale; id?: string }) {
  const L = messages(locale).light;
  return (
    <section className="ag-film ag-panel" aria-labelledby={`${id}-t`}>
      <SectionHead id={`${id}-t`} label={L.filmBold} title={L.filmTitle} lead={L.filmLead} split />
      <figure className="ag-film__frame" data-reveal="up">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet="/video/workshop-tall-poster.webp" width={720} height={1280} />
          <img src="/video/workshop-poster.webp" alt="" width={1920} height={1080} loading="lazy" decoding="async" />
        </picture>
        <video muted loop playsInline preload="none" aria-hidden="true" data-autoplay
          data-src-wide="/video/workshop-1080.mp4" data-src-mid="/video/workshop-720.mp4" data-src-tall="/video/workshop-tall.mp4" />
      </figure>
    </section>
  );
}

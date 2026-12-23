/* An event told piece by piece: the entrance arch, the pylon stand, the flags, the backdrop and so on. The stage sticks while the
   page scrolls and each piece's picture slides up over the last, its words changing beside it (src/scripts/agency/story.js,
   src/styles/agency/story.css). Without motion the pieces are a plain grid. The same pieces, each with its quote button,
   are in the range's list below. */
import { Kicker } from './parts';

export interface StoryItem { slug: string; name: string; line: string; src: string; stock: boolean }
interface EventStoryProps { label: string; title: string; stockTag: string; items: StoryItem[] }

const pad = (n: number): string => String(n).padStart(2, '0');

export function EventStory({ label, title, stockTag, items }: EventStoryProps) {
  if (items.length === 0) return null;
  return (
    <section className="ag-panel ag-story" aria-labelledby="story-t">
      <Kicker bold={label} />
      <h2 id="story-t" className="lsection-title">{title}</h2>
      <div className="ag-story__scene" data-story>
        <div className="ag-story__stage">
          <ol className="ag-story__list">
            {items.map((it, i) => (
              <li key={it.slug} className="ag-story__item" data-story-item>
                <div className="ag-story__pic">
                  <img src={it.src} alt="" width="800" height="800" loading="lazy" decoding="async" />
                  {it.stock && <span className="ag-sample ag-story__tag">{stockTag}</span>}
                </div>
                <div className="ag-story__text">
                  <span className="ag-story__n ltr" aria-hidden="true">{pad(i + 1)} / {pad(items.length)}</span>
                  <h3 className="ag-story__name">{it.name}</h3>
                  <p className="ag-story__line">{it.line}</p>
                </div>
              </li>
            ))}
          </ol>
          <span className="ag-story__bar" aria-hidden="true"><i data-story-bar /></span>
        </div>
      </div>
    </section>
  );
}

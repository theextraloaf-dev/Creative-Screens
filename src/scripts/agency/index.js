/* The agency pages' motion (loaded lazily by motion.js when [data-agency] is on the page, so only when motion is
   allowed: with reduced motion or no JS the page is already in its final state). Plain scroll reveals and count-ups
   are motion.js's own ([data-reveal], [data-count]); this adds the agency style's own: titles that rise letter by
   letter (word by word in Arabic, whose letters must stay joined), counters that roll their digits, the hero tile's
   cross-fade and clip, the films and clips, the road across Oman, the service columns opening on touch screens, and
   the values band that drifts with the scroll and rests while off screen. */
import { SplitText } from 'gsap/SplitText';

/** Plays a muted clip only while it is on screen; nothing loads until it is near. */
function playWhileVisible(v, src) {
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!v.getAttribute('src')) v.src = src();
      v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }, { rootMargin: '200px 0px', threshold: 0.01 });
  v.addEventListener('playing', () => v.classList.add('is-playing'));
  io.observe(v);
  return () => io.disconnect();
}

/** The hero tile: one picture at a time, the next fading in every 4 s while the tile is on screen; a picture's clip
    plays while that picture shows. */
function heroTile() {
  const tile = document.querySelector('[data-tiles]');
  if (!tile) return () => {};
  const pics = [...tile.querySelectorAll('[data-tile]')];
  let i = 0, timer = 0, visible = true;
  const show = (n) => {
    pics.forEach((p, k) => {
      p.classList.toggle('is-on', k === n);
      const v = p.querySelector('video');
      if (!v) return;
      if (k === n && visible) { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    });
  };
  pics.forEach((p) => p.querySelector('video')?.addEventListener('playing', (e) => e.target.classList.add('is-playing')));
  const tick = () => { i = (i + 1) % pics.length; show(i); };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    clearInterval(timer);
    if (visible && pics.length > 1) timer = setInterval(tick, 4000);
    show(i);
  }, { threshold: 0.1 });
  io.observe(tile);
  return () => { io.disconnect(); clearInterval(timer); };
}

/** The workshop film: the vertical cut on portrait phones, the three-panel cut otherwise (720p on smaller screens). */
function film() {
  const v = document.querySelector('.ag-film video[data-autoplay]');
  if (!v) return () => {};
  const portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const small = innerWidth < 1100 || navigator.connection?.saveData;
  return playWhileVisible(v, () => (portrait ? v.dataset.srcTall : small ? v.dataset.srcMid : v.dataset.srcWide));
}

/** Short muted clips elsewhere (an inner page's head tiles): each plays only while on screen. */
function clips() {
  const vids = [...document.querySelectorAll('video[data-autoplay][data-src]')].filter((v) => !v.closest('[data-tiles]'));
  const undo = vids.map((v) => playWhileVisible(v, () => v.dataset.src));
  return () => undo.forEach((u) => u());
}

/** The titles that rise letter by letter. Kept in one list with the CSS that hides them until they are split
    (pages.css, TITLES), so a title is never hidden without being animated. The page head's title is not one: it is on
    the first screen, so it rises in CSS and never waits for this script. */
const TITLES = '.ag-head .ag-h2, .lsection-title, .ag-close__title, .ag-contact__title';

function titles({ gsap }) {
  const els = [...document.querySelectorAll(TITLES)];
  if (!els.length) return () => {};
  const arabic = document.documentElement.lang === 'ar';
  const splits = [];
  const tweens = [];
  (document.fonts?.ready ?? Promise.resolve()).then(() => {
    els.forEach((el) => {
      const split = SplitText.create(el, arabic
        ? { type: 'words', wordsClass: 'ag-w' }
        : { type: 'words,chars', wordsClass: 'ag-w', charsClass: 'ag-ch' });
      splits.push(split);
      const parts = arabic ? split.words : split.chars;
      tweens.push(gsap.from(parts, {
        opacity: 0,
        yPercent: arabic ? 40 : 70,
        rotateX: arabic ? 0 : -75,
        transformPerspective: 500,
        transformOrigin: '50% 100%',
        duration: arabic ? 0.7 : 0.75,
        ease: 'power3.out',
        stagger: arabic ? 0.06 : Math.min(0.022, 0.6 / parts.length),
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      }));
      el.classList.add('is-split');
    });
  });
  return () => { tweens.forEach((t) => t.kill()); splits.forEach((sp) => sp.revert()); els.forEach((el) => el.classList.remove('is-split')); };
}

/** Counters that roll their digits into place (odometer style). The final figure stays in the HTML (and, once
    rolled, in a visually hidden copy); the rolling digits are decoration. */
function rolls({ gsap }) {
  const els = [...document.querySelectorAll('[data-roll]')];
  const tweens = [];
  els.forEach((el) => {
    const text = el.textContent;
    // screen readers hear the figure once (the hidden copy); the rolling digits are hidden from them
    el.replaceChildren(Object.assign(document.createElement('span'), { textContent: text, className: 'sr-only' }));
    let k = 0;
    for (const ch of text) {
      if (!/[0-9]/.test(ch)) {
        const mark = Object.assign(document.createElement('span'), { textContent: ch, className: 'ag-roll__mark' });
        mark.setAttribute('aria-hidden', 'true');
        el.append(mark);
        continue;
      }
      const cell = Object.assign(document.createElement('span'), { className: 'ag-roll' });
      const strip = Object.assign(document.createElement('span'), { className: 'ag-roll__strip' });
      // two runs of 0-9: every digit turns over at least once before it settles
      for (let n = 0; n < 20; n++) strip.append(Object.assign(document.createElement('span'), { textContent: String(n % 10) }));
      cell.append(strip);
      cell.setAttribute('aria-hidden', 'true');
      el.append(cell);
      const d = Number(ch);
      tweens.push(gsap.fromTo(strip, { yPercent: 0 }, {
        yPercent: -((10 + d) / 20) * 100,
        duration: 1.4 + k * 0.15,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      }));
      k++;
    }
  });
  return () => tweens.forEach((t) => t.kill());
}

/** Across Oman: the road draws from the workshop as the section scrolls through, and each town lights up when the
    road reaches it. */
function road({ gsap, ScrollTrigger }) {
  const sec = document.querySelector('[data-route]');
  const path = sec?.querySelector('[data-road]');
  if (!sec || !path) return () => {};
  const towns = [...sec.querySelectorAll('[data-city]')];
  const stops = [...sec.querySelectorAll('[data-stop]')];
  const at = towns.map((t) => Number(t.dataset.at));
  const st = ScrollTrigger.create({
    trigger: sec,
    start: 'top 70%',
    end: 'bottom 60%',
    scrub: 0.6,
    onUpdate: ({ progress }) => {
      gsap.set(path, { strokeDashoffset: 1 - progress });
      at.forEach((a, k) => {
        const on = progress >= a - 0.001;
        towns[k]?.classList.toggle('is-on', on);
        stops[k]?.classList.toggle('is-on', on);
      });
    },
  });
  return () => st.kill();
}

/** Touch screens have no hover: a service column lifts its white cover while it sits in the middle of the screen. */
function servicePeek() {
  const items = [...document.querySelectorAll('[data-svc]')];
  if (!items.length || !matchMedia('(hover: none)').matches) return () => {};
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-open', e.isIntersecting)), { rootMargin: '-42% 0px -42% 0px' });
  items.forEach((el) => io.observe(el));
  return () => { io.disconnect(); items.forEach((el) => el.classList.remove('is-open')); };
}

/** The values band: its rows run on their own (CSS) and drift further, in opposite directions, as the page scrolls
    past; they rest while the band is off screen. */
function ticker({ ScrollTrigger }) {
  const band = document.querySelector('.ag-ticker');
  if (!band) return () => {};
  const rows = [...band.querySelectorAll('[data-ticker]')];
  const io = new IntersectionObserver(([e]) => band.classList.toggle('is-off', !e.isIntersecting));
  io.observe(band);
  const st = ScrollTrigger.create({
    trigger: band,
    start: 'top bottom',
    end: 'bottom top',
    scrub: 0.4,
    onUpdate: ({ progress }) => rows.forEach((r) => r.style.setProperty('--shift', `${((progress - 0.5) * 240 * Number(r.dataset.dir || 1)).toFixed(1)}px`)),
  });
  return () => { io.disconnect(); st.kill(); };
}

export function initAgency({ gsap, ScrollTrigger }) {
  const undo = [titles({ gsap }), rolls({ gsap }), heroTile(), film(), clips(), road({ gsap, ScrollTrigger }), ticker({ ScrollTrigger }), servicePeek()];
  return () => undo.forEach((u) => u());
}

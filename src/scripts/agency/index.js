/* The agency pages' motion (loaded lazily by motion.js when [data-agency] is on the page, so only when motion is
   allowed: with reduced motion or no JS the page is already in its final state). Plain scroll reveals and count-ups
   are motion.js's own ([data-reveal], [data-count]); this adds the agency style's own: titles that rise letter by
   letter (word by word in Arabic, whose letters must stay joined), counters that roll their digits, the hero tile's
   cross-fade and clip, the films and clips, the road across Oman, the service columns opening on touch screens, and
   the values band that drifts with the scroll and rests while off screen. */
import { SplitText } from 'gsap/SplitText';
import { hero } from './hero.js';
import { story } from './story.js';

/** Plays a muted clip only while it is on screen; nothing loads until it is near. */
function playWhileVisible(v, src) {
  let visible = false;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) {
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
        duration: 0.8,
        ease: 'power4.out',
        stagger: arabic ? 0.06 : Math.min(0.022, 0.6 / parts.length),
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      }));
      el.classList.add('is-split');
    });
  });
  return () => { tweens.forEach((t) => t.kill()); splits.forEach((sp) => sp.revert()); els.forEach((el) => el.classList.remove('is-split')); };
}

/** Counters that run: each number counts up from 0 to its figure once the list is well on screen, one after another,
    and runs again if the reader scrolls back above it and comes down again. The final figure stays in the HTML (and in a
    visually hidden copy for screen readers); the running digits are decoration, set in fixed-width figures so they
    don't shimmy, and left on the start edge so the number stays lined up with its label. */
function rolls({ gsap, ScrollTrigger }) {
  const els = [...document.querySelectorAll('[data-roll]')];
  const undo = [];
  els.forEach((el, k) => {
    const text = el.textContent;
    const end = Number(el.dataset.count ?? text.replace(/[^0-9]/g, ''));
    if (!Number.isFinite(end)) return;
    const show = text.includes(',') ? (n) => n.toLocaleString('en-US') : (n) => String(n);
    const run = Object.assign(document.createElement('span'), { textContent: text, className: 'ag-run' });
    run.setAttribute('aria-hidden', 'true');
    el.replaceChildren(Object.assign(document.createElement('span'), { textContent: text, className: 'sr-only' }), run);
    const state = { v: 0 };
    const paint = () => { run.textContent = show(Math.round(state.v)); };
    const tween = gsap.to(state, { v: end, duration: 2.2, ease: 'power3.out', delay: (k % 4) * 0.15, paused: true, onUpdate: paint, onComplete: () => { run.textContent = text; } });
    const reset = () => { tween.pause(0); state.v = 0; paint(); };
    reset();
    const st = ScrollTrigger.create({
      trigger: el.closest('ul, ol') ?? el,
      start: 'top 78%',
      onEnter: () => tween.restart(true),
      onLeaveBack: reset,
    });
    undo.push(() => { st.kill(); tween.kill(); el.replaceChildren(text); });
  });
  return () => undo.forEach((f) => f());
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

/** While the loader's black screen is up (chrome.css), the page holds still at the top: smooth scroll stops and
    starts again as the wipe ends, so the hero's entrance is always the first thing seen. */
function loaderHold({ lenis }) {
  const gone = document.querySelector('[data-agency-load]')?.getAnimations().find((a) => a.animationName === 'ag-load-gone');
  if (!lenis || !gone || gone.playState === 'finished') return () => {};
  lenis.scrollTo(0, { immediate: true });
  lenis.stop();
  let held = true;
  const release = () => { if (held) { held = false; lenis.start(); } };
  gone.finished.then(release, release);
  return release;
}

/** Vision & mission (VisionMission.tsx): each statement's words fill from faint to full ink with the scroll, and a lime
    marker sweeps under its promise once it has filled. Wide screens pin the stage for three screens of scroll: vision
    fills over the first stretch, then mission takes its place (the counter rolls 01 → 02) and fills over the last;
    the bar on the side follows the whole way. Phones: the two stack and each fills as it passes. */
function vision({ gsap, ScrollTrigger }) {
  const scene = document.querySelector('[data-vm]');
  if (!scene) return () => {};
  const slides = [...scene.querySelectorAll('[data-vm-slide]')];
  const words = slides.map((s) => [...s.querySelectorAll('.ag-vm__w')]);
  const strip = scene.querySelector('[data-vm-strip]');
  const bar = scene.querySelector('[data-vm-bar]');
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const fill = (k, p) => {
    const ws = words[k];
    ws.forEach((w, i) => w.style.setProperty('--f', clamp01(p * ws.length - i).toFixed(2)));
    slides[k].classList.toggle('is-done', p >= 0.999);
  };
  scene.classList.add('is-live');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    scene.classList.add('is-pinned');
    const show = (p) => {
      const at = p < 0.5 ? 0 : 1;
      slides.forEach((s, k) => { s.classList.toggle('is-on', k === at); s.classList.toggle('is-past', k < at); });
      strip?.style.setProperty('--at', String(at));
      bar?.style.setProperty('--p', p.toFixed(3));
      fill(0, clamp01(p / 0.38));
      fill(1, clamp01((p - 0.54) / 0.38));
    };
    const st = ScrollTrigger.create({ trigger: scene, start: 'top top', end: 'bottom bottom', onUpdate: (t) => show(t.progress) });
    show(st.progress);
    return () => { scene.classList.remove('is-pinned'); slides.forEach((s) => s.classList.remove('is-on', 'is-past')); };
  });
  mm.add('(max-width: 899px)', () => {
    slides.forEach((s, k) => {
      const st = ScrollTrigger.create({ trigger: s, start: 'top 85%', end: 'bottom 50%', onUpdate: (t) => fill(k, t.progress) });
      fill(k, st.progress);
    });
  });
  ScrollTrigger.refresh();
  return () => {
    mm.revert();
    scene.classList.remove('is-live', 'is-pinned');
    slides.forEach((s) => s.classList.remove('is-done'));
    words.flat().forEach((w) => w.style.removeProperty('--f'));
  };
}

/** The values index (VisionMission.tsx): each row arrives as it scrolls in; the row crossing the middle of the screen
    is lit, the side counter rolls to its number and the lime bar fills with the way through the list. */
function values({ ScrollTrigger }) {
  const root = document.querySelector('[data-values]');
  if (!root) return () => {};
  const rows = [...root.querySelectorAll('[data-value]')];
  const strip = root.querySelector('[data-values-strip]');
  const bar = root.querySelector('[data-values-bar]');
  root.classList.add('is-live');
  const light = (i) => {
    rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    strip?.style.setProperty('--at', String(i));
  };
  light(0);
  const triggers = rows.flatMap((row, i) => [
    ScrollTrigger.create({ trigger: row, start: 'top 92%', once: true, onEnter: () => row.classList.add('is-in') }),
    ScrollTrigger.create({ trigger: row, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => st.isActive && light(i) }),
  ]);
  triggers.push(ScrollTrigger.create({
    trigger: root.querySelector('.ag-values__list'),
    start: 'top 55%',
    end: 'bottom 55%',
    onUpdate: ({ progress }) => bar?.style.setProperty('--p', progress.toFixed(3)),
  }));
  return () => {
    triggers.forEach((t) => t.kill());
    root.classList.remove('is-live');
    rows.forEach((r) => r.classList.remove('is-in', 'is-on'));
  };
}

/** Our work (WorkPanels.tsx): wide screens pin the section and the page scroll carries the case panels sideways, one
    panel per screen of scroll; the count, bar and arrows follow the scroll, and tabbing into a panel scrolls to it.
    Phones and reduced motion keep the swipe slider (src/behaviors/slider.ts). */
function workScroll({ gsap, ScrollTrigger, lenis }) {
  const sec = document.querySelector('[data-work-scroll]');
  const track = sec?.querySelector('[data-track]');
  if (!track || track.children.length < 2) return () => {};
  const slides = [...track.children];
  const last = slides.length - 1;
  const count = sec.querySelector('[data-slide-n]');
  const bar = sec.querySelector('[data-slide-bar]');
  const prev = sec.querySelector('[data-prev]');
  const next = sec.querySelector('[data-next]');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const rtl = getComputedStyle(track).direction === 'rtl';
    let travel = 0;
    const measure = () => {
      const a = slides[0].getBoundingClientRect();
      const b = slides[1].getBoundingClientRect();
      travel = Math.round(Math.abs(b.left - a.left) * last);
      sec.style.setProperty('--travel', `${travel}px`);
    };
    const set = (p) => {
      track.style.setProperty('--x', `${((rtl ? 1 : -1) * p * travel).toFixed(1)}px`);
      if (count) count.textContent = String(Math.round(p * last) + 1).padStart(2, '0');
      bar?.style.setProperty('--p', ((p * last + 1) / slides.length).toFixed(3));
      if (prev) prev.disabled = p < 0.02;
      if (next) next.disabled = p > 0.98;
    };
    track.scrollLeft = 0;
    sec.classList.add('is-hscroll');
    measure();
    ScrollTrigger.addEventListener('refreshInit', measure);
    const st = ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (t) => set(t.progress) });
    const to = (i, immediate = false) => {
      const y = st.start + (Math.min(last, Math.max(0, i)) / last) * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, immediate ? { immediate: true } : { duration: 1.1 });
      else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
    };
    const at = () => Math.round(st.progress * last);
    const onPrev = (e) => { e.stopImmediatePropagation(); to(at() - 1); };
    const onNext = (e) => { e.stopImmediatePropagation(); to(at() + 1); };
    const onFocus = (e) => {
      const i = slides.findIndex((s) => s.contains(e.target));
      if (i >= 0 && i !== at()) to(i, true);
    };
    prev?.addEventListener('click', onPrev, true);
    next?.addEventListener('click', onNext, true);
    track.addEventListener('focusin', onFocus);
    set(st.progress);
    ScrollTrigger.refresh();
    return () => {
      st.kill();
      ScrollTrigger.removeEventListener('refreshInit', measure);
      prev?.removeEventListener('click', onPrev, true);
      next?.removeEventListener('click', onNext, true);
      track.removeEventListener('focusin', onFocus);
      sec.classList.remove('is-hscroll');
      sec.style.removeProperty('--travel');
      track.style.removeProperty('--x');
    };
  });
  return () => mm.revert();
}

export function initAgency({ gsap, ScrollTrigger, lenis }) {
  // the liquid photos load on their own (Three.js is only fetched on a page that has them)
  let unLiquid = () => {};
  let gone = false;
  if (document.querySelector('[data-liquid]')) {
    import('./liquid.js').then((m) => { if (!gone) unLiquid = m.initLiquid({ gsap, lenis }); }).catch((e) => console.warn('Liquid photos unavailable', e));
  }
  const undo = [() => { gone = true; unLiquid(); }, loaderHold({ lenis }), titles({ gsap }), rolls({ gsap, ScrollTrigger }), values({ ScrollTrigger }), vision({ gsap, ScrollTrigger }), story({ ScrollTrigger }), hero({ gsap, ScrollTrigger, lenis }), heroTile(), film(), clips(), road({ gsap, ScrollTrigger }), ticker({ ScrollTrigger }), servicePeek(), workScroll({ gsap, ScrollTrigger, lenis })];
  return () => undo.forEach((u) => u());
}

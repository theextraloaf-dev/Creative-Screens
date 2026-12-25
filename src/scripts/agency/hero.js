/* The home hero's scroll story (Hero.tsx): the stage sticks, one lime sheet plays through its frames on one canvas with
   the scroll, and the page pans from place to place while the sheet is in the air. Runs only when motion is allowed; with
   data saving on, or in a browser that can't read the frames, the six scenes stand as still pictures. */
import crops from '../../data/hero-crops.json';
import { BEYOND, COUNT, FIRST, HERO_SIZE, HERO_WIDE, REST, lastOf } from '../../data/hero-frames.ts';
import { REACH, SCENE_AT, backdrop, driveOn, heroAt, wave } from '../../lib/hero-scroll.ts';
import { onChange } from '../../lib/on-change.ts';
import { fetchInTurn, fetchPictures, holdNothingBack } from './hero-pictures.js';
import { reel } from './hero-reel.js';

const PLACE = [0, 1, 2, 3, 3, 4]; // where each scene lies: the stand by day and by night are one place
const DAY = 3;
const NIGHT = 4;
const LOOP = Array.from({ length: COUNT.wave }, (_, i) => FIRST.wave + i);
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const clamp01 = (x) => clamp(x, 0, 1);

/** The page's own part of the story: the scenes, their words, the pictures behind the sheet, the progress line. What
    moves with the scroll is set on the very element that moves. A CSS variable on the section would be shorter, but then
    the browser restyles everything in it for each frame, which was most of the time a frame took. */
function setting(root) {
  const scenes = [...root.querySelectorAll('[data-hero-scene]')];
  const layers = [...root.querySelectorAll('[data-show]')].map((el) => ({ el, from: Number(el.dataset.from ?? 0), to: Number(el.dataset.to ?? Infinity) }));
  const rests = new Map([...root.querySelectorAll('[data-rest]')].filter((el) => Number(el.dataset.rest) !== REST.fly).map((el) => [Number(el.dataset.rest), el]));
  const marks = [...root.querySelectorAll('[data-hero-go]')];
  const words = scenes.map((el) => el.querySelector('.ag-hero__giant'));
  const slide = scenes.map((el) => onChange((screens) => { el.style.transform = `translate3d(0, ${(screens * 100).toFixed(2)}%, 0)`; }));
  const drift = words.map((el) => onChange((share) => { el.style.translate = `${(share * 40).toFixed(2)}cqw 0`; }));
  const light = onChange((dark) => { scenes[NIGHT].style.opacity = dark.toFixed(3); });
  const fill = marks.map((el) => onChange((share) => el.style.setProperty('--f', share)));
  const point = onChange((act) => marks.forEach((el, i) => (act === i ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'))));
  let awake = 0;
  let sharp = null;
  return {
    scenes,
    marks,
    show(progress, { pan, dark, act }) {
      light(dark);
      root.classList.toggle('is-night', Math.round(pan) === 1 || (Math.round(pan) === 3 && dark > 0.5)); // a dark place fills the screen
      scenes.forEach((el, i) => {
        const away = Math.abs(PLACE[i] - pan) >= 1 || (i === DAY && dark === 1) || (i === NIGHT && dark === 0);
        el.classList.toggle('is-said', act === i);
        el.classList.toggle('is-away', away);
        slide[i](clamp(PLACE[i] - pan, -1, 1)); // further off than one screen looks the same as just off it
        if (!away) drift[i](SCENE_AT[i] - progress);
      });
      marks.forEach((_, i) => {
        fill[i](i ? clamp01((progress - SCENE_AT[i - 1]) / (SCENE_AT[i] - SCENE_AT[i - 1])).toFixed(3) : '1');
      });
      point(act);
      for (; act && awake < scenes.length && awake <= act + 1; awake++) fetchPictures(scenes[awake], { priority: 'high' }); // a reader who is ahead of fetchInTurn
    },
    /** The pictures that go with a frame; resting on one, its sharper still takes the canvas's place. `behind`: the frame
        whose pictures stand behind it, if that is another. */
    dress(frame, behind = frame) {
      layers.forEach(({ el, from, to }) => el.classList.toggle('is-off', behind < from || behind > to));
      root.classList.toggle('is-driving', frame >= FIRST.drive && frame <= lastOf('drive'));
      root.classList.toggle('is-gone', frame >= FIRST.drive && frame <= lastOf('fly'));
      const still = rests.get(frame);
      const next = still?.querySelector('img')?.naturalWidth ? still : null;
      if (next === sharp) return;
      sharp?.classList.remove('is-sharp');
      next?.classList.add('is-sharp');
      root.classList.toggle('is-resting', Boolean(next));
      sharp = next;
    },
    clear() {
      layers.forEach(({ el }) => el.classList.remove('is-off'));
      sharp?.classList.remove('is-sharp');
      scenes.forEach((el) => el.classList.remove('is-said', 'is-away'));
      root.classList.remove('is-live', 'is-ready', 'is-night', 'is-resting', 'is-driving', 'is-gone');
      scenes.forEach((el) => { el.style.transform = ''; el.style.opacity = ''; });
      words.forEach((el) => { el.style.translate = ''; });
    },
  };
}

/** Draws the sheet: one frame at a time, each only where it is, since frames are cropped. */
function painter(canvas, stage, kind) {
  const ctx = canvas.getContext('2d');
  const { width, height } = HERO_SIZE[kind];
  const rear = crops[kind][lastOf('drive')][0];
  canvas.height = height;
  let edge = width;
  let drawn = null;
  let place = null;
  const wipe = () => { if (drawn !== null) ctx.clearRect(...place); drawn = null; };
  return {
    drawn: () => drawn,
    wipe,
    /** The page may go on past the picture (in Arabic, on a tablet): the canvas then goes on with it, for the van to leave by. */
    fit() {
      const shot = canvas.parentElement.getBoundingClientRect();
      if (!shot.width) return;
      const now = Math.ceil(((stage.getBoundingClientRect().right - shot.left) / shot.width) * width);
      if (now !== edge) wipe(); // the van may have to be drawn somewhere else
      edge = now;
      const wide = Math.min(Math.max(edge, width), width + BEYOND);
      canvas.style.setProperty('--pic', (width / wide).toFixed(5));
      canvas.style.setProperty('--far', edge > wide ? '88%' : '100%'); // the widest screens of all: it drives into the dark
      if (canvas.width === wide) return;
      canvas.width = wide; // which also clears it
      drawn = null;
    },
    draw(n, bitmap) {
      if (n === drawn) return;
      wipe();
      const [x, y, w, h] = crops[kind][n];
      place = [x + Math.round(driveOn(n, edge, rear)), y, w, h];
      ctx.drawImage(bitmap, ...place);
      drawn = n;
    },
  };
}

function play(root, kind, { gsap, ScrollTrigger, lenis }, giveUp) {
  const page = setting(root);
  const stage = root.querySelector('.ag-hero__stage');
  const paint = painter(root.querySelector('[data-hero-canvas]'), stage, kind);
  const stuckAt = () => Math.round(parseFloat(getComputedStyle(stage).top) || 0); // under the site's header
  let state = heroAt(0);
  let phase = null;
  let frame = 0;
  const draw = () => {
    const found = frames.at(frame);
    if (found) { paint.draw(...found); root.classList.add('is-ready'); }
    else if (paint.drawn() !== null && Math.abs(paint.drawn() - frame) > REACH * 2) paint.wipe();
    page.dress(paint.drawn() ?? frame, backdrop(paint.drawn(), frame));
  };
  const frames = reel(kind, () => draw(), giveUp);
  const aim = (seconds) => {
    // the finished stand is one picture from here on, with only the sheet left to draw
    const target = state.frame === lastOf('build') ? REST.build : state.frame;
    const next = wave(phase, target, seconds);
    phase = next.phase;
    if (next.frame !== frame || !seconds) { frame = next.frame; frames.aim(frame, phase === null ? [] : LOOP); }
    draw();
  };
  const show = (progress) => { state = heroAt(progress); page.show(progress, state); aim(0); };
  const tick = (_time, delta) => { if (phase !== null && st.isActive) aim(Math.min(delta, 100) / 1000); };

  root.classList.add('is-live');
  const st = ScrollTrigger.create({ trigger: root, start: () => `top ${stuckAt()}`, end: 'bottom bottom', invalidateOnRefresh: true, onUpdate: (t) => show(t.progress), onRefresh: () => { paint.fit(); draw(); } });
  paint.fit();
  show(st.progress);
  gsap.ticker.add(tick);

  const goTo = (i, immediate) => {
    const y = i ? st.start + (st.end - st.start) * SCENE_AT[i] : 0;
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  };
  const onClick = (e) => {
    const i = page.marks.indexOf(e.target.closest('[data-hero-go]'));
    if (i >= 0) goTo(i, false);
  };
  // a link reached with the keyboard may be in a scene that is off screen: go to where it shows, once the browser has
  // done its own scrolling to it
  let focusing = 0;
  const onFocus = (e) => {
    cancelAnimationFrame(focusing);
    if (!e.target.matches(':focus-visible')) return; // a click focuses too, and must not move what it is on
    const i = page.scenes.findIndex((s) => s.contains(e.target));
    if (i >= 0) focusing = requestAnimationFrame(() => { if (state.act !== i || state.pan !== PLACE[i] || root.classList.contains('is-gone')) goTo(i, true); });
  };
  root.addEventListener('load', draw, true); // the sharp still of the frame on show may just have come in
  root.addEventListener('click', onClick);
  root.addEventListener('focusin', onFocus);
  ScrollTrigger.refresh();
  return () => {
    gsap.ticker.remove(tick);
    frames.stop();
    st.kill();
    cancelAnimationFrame(focusing);
    root.removeEventListener('load', draw, true);
    root.removeEventListener('click', onClick);
    root.removeEventListener('focusin', onFocus);
    page.clear();
  };
}

export function hero({ gsap, ScrollTrigger, lenis }) {
  const root = document.querySelector('[data-hero]');
  if (!root) return () => {};
  if (!root.querySelector('[data-hero-canvas]')?.getContext('2d') || !window.createImageBitmap || navigator.connection?.saveData) {
    holdNothingBack(root);
    return () => {};
  }
  fetchInTurn([...root.querySelectorAll('[data-hero-scene]')]);
  const mm = gsap.matchMedia();
  const giveUp = () => { mm.revert(); holdNothingBack(root); ScrollTrigger.refresh(); }; // the page has just lost several screens of height
  mm.add({ wide: HERO_WIDE, tall: `not all and ${HERO_WIDE}` }, ({ conditions }) => play(root, conditions.wide ? 'wide' : 'tall', { gsap, ScrollTrigger, lenis }, giveUp));
  return () => mm.revert();
}

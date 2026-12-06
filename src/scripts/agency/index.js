/* The agency homepage's motion (loaded lazily by motion.js when [data-agency] is on the page, so only when motion
   is allowed: with reduced motion or no JS the page is already in its final state). Scroll reveals and count-ups
   are motion.js's own ([data-reveal], [data-count]); this adds what is particular to the homepage:
   the first-visit bar loader, the hero tile's cross-fade and clip, the workshop film, the road across Oman, and
   pausing the ticker while it is off screen. */

const LOADER_KEY = 'cs-agency-loader';

/** The bar loader is pure CSS (chrome.css); once it has played, remember it so a return visit skips it. */
function rememberLoader() {
  const el = document.querySelector('[data-agency-load]');
  if (!el || getComputedStyle(el).display === 'none') return;
  el.addEventListener('animationend', (e) => {
    if (e.target !== el) return;
    try { localStorage.setItem(LOADER_KEY, '1'); } catch { /* private mode: it plays again next time */ }
  });
}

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

/** The ticker rows are CSS animations; pause them while the band is off screen. */
function ticker() {
  const band = document.querySelector('.ag-ticker');
  if (!band) return () => {};
  const io = new IntersectionObserver(([e]) => band.classList.toggle('is-off', !e.isIntersecting));
  io.observe(band);
  return () => io.disconnect();
}

export function initAgency({ gsap, ScrollTrigger }) {
  rememberLoader();
  const undo = [heroTile(), film(), clips(), road({ gsap, ScrollTrigger }), ticker()];
  return () => undo.forEach((u) => u());
}

/* The Services page's head film (src/components/agency/ServicesHead.tsx): plays only while on screen and not paused by
   the visitor, 720p on smaller screens or with data saving. The lime tag names the service each cut shows, and the
   title steps aside for the film's logo card. */
export function servicesFilm() {
  const root = document.querySelector('[data-services-film]');
  const v = root?.querySelector('video');
  if (!v) return () => {};
  const button = root.querySelector('[data-film-pause]');
  const beats = [...root.querySelectorAll('[data-beat]')];
  const logoAt = Number(v.dataset.logoAt);
  const small = innerWidth < 1100 || navigator.connection?.saveData;
  let visible = false, held = false, frame = 0, on = null;

  const update = () => {
    if (visible && !held) {
      if (!v.getAttribute('src')) v.src = small ? v.dataset.srcMid : v.dataset.srcWide;
      v.play().catch(() => {});   // autoplay blocked: the poster stays
    } else if (!v.paused) v.pause();
  };
  const sync = () => {
    const t = v.currentTime;
    const logo = t >= logoAt;
    const next = logo ? null : beats.findLast((b) => t >= Number(b.dataset.beat)) ?? null;
    if (next !== on) { on?.classList.remove('is-on'); next?.classList.add('is-on'); on = next; }
    root.classList.toggle('is-logo', logo && !held);
    frame = v.paused ? 0 : requestAnimationFrame(sync);
  };
  const playing = () => { v.classList.add('is-playing'); cancelAnimationFrame(frame); sync(); };
  const toggle = () => {
    held = !held;
    button.setAttribute('aria-label', held ? button.dataset.play : button.dataset.pause);
    button.firstElementChild.textContent = held ? '▶' : '❚❚';
    update(); sync();
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }, { threshold: 0.01 });

  v.addEventListener('playing', playing);
  button?.addEventListener('click', toggle);
  io.observe(root);
  return () => {
    io.disconnect(); cancelAnimationFrame(frame); v.pause();
    v.removeEventListener('playing', playing); button?.removeEventListener('click', toggle);
    root.classList.remove('is-logo');
  };
}

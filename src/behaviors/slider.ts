/* A scroll-snap slider ([data-slider]): the track scrolls by touch, trackpad or keyboard on its own; the arrows step
   one slide at a time, and the count and bar follow the slide in view. Right-to-left aware (scrollLeft runs negative
   in Arabic). Works with or without motion. */
export function initSliders(): () => void {
  const undo = [...document.querySelectorAll<HTMLElement>('[data-slider]')].map((root) => {
    const track = root.querySelector<HTMLElement>('[data-track]');
    const prev = root.querySelector<HTMLButtonElement>('[data-prev]');
    const next = root.querySelector<HTMLButtonElement>('[data-next]');
    const count = root.querySelector<HTMLElement>('[data-slide-n]');
    const bar = root.querySelector<HTMLElement>('[data-slide-bar]');
    if (!track) return () => {};
    const slides = [...track.children] as HTMLElement[];
    const rtl = getComputedStyle(track).direction === 'rtl';
    const step = () => (slides[1] ? Math.abs(slides[1].offsetLeft - slides[0].offsetLeft) : track.clientWidth);
    const index = () => Math.min(slides.length - 1, Math.round(Math.abs(track.scrollLeft) / step()));
    const update = () => {
      const i = index();
      if (count) count.textContent = String(i + 1).padStart(2, '0');
      if (bar) bar.style.setProperty('--p', String((i + 1) / slides.length));
      const max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = Math.abs(track.scrollLeft) < 4;
      if (next) next.disabled = Math.abs(track.scrollLeft) > max - 4;
    };
    const go = (by: number) => track.scrollBy({ left: by * step() * (rtl ? -1 : 1), behavior: 'smooth' });
    const onPrev = () => go(-1);
    const onNext = () => go(1);
    prev?.addEventListener('click', onPrev);
    next?.addEventListener('click', onNext);
    track.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      prev?.removeEventListener('click', onPrev);
      next?.removeEventListener('click', onNext);
      track.removeEventListener('scroll', update);
    };
  });
  return () => undo.forEach((u) => u());
}

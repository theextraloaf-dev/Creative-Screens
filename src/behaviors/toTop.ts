/* Back to top: the button shows once the first screen has scrolled away, and its ring fills with how far down the
   page the reader is (--p, 0 to 1). Works with or without motion; with Lenis the #main link scrolls smoothly. */
export function initToTop(): () => void {
  const btn = document.querySelector<HTMLElement>('[data-totop]');
  if (!btn) return () => {};
  let raf = 0;
  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    btn.style.setProperty('--p', p.toFixed(3));
    btn.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.8);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    cancelAnimationFrame(raf);
  };
}

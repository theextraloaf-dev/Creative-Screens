/* Back to top: the button shows once the first screen has scrolled away, and its ring fills with how far down the
   page the reader is (--p, 0 to 1). On phones it shows only on the way back up (src/lib/phone-chrome.ts). Works with or without motion; with Lenis the #main link scrolls smoothly. */
import { quoteOnScreen, showToTop } from '@/lib/phone-chrome';

const TURN = 8; // px of travel before a change of direction counts

export function initToTop(): () => void {
  const btn = document.querySelector<HTMLElement>('[data-totop]');
  if (!btn) return () => {};
  const quote = document.getElementById('quote');
  const phone = window.matchMedia('(max-width: 899px)');
  let raf = 0;
  let lastY = window.scrollY;
  let goingUp = false;
  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    btn.style.setProperty('--p', p.toFixed(3));
    const y = window.scrollY;
    if (Math.abs(y - lastY) >= TURN) { goingUp = y < lastY; lastY = y; }
    btn.classList.toggle('is-on', showToTop({
      y,
      viewport: window.innerHeight,
      phone: phone.matches,
      goingUp,
      atQuote: quoteOnScreen(quote?.getBoundingClientRect() ?? null, window.innerHeight),
    }));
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

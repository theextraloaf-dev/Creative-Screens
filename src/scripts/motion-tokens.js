// Motion tokens. Keep in step with the CSS variables in src/styles/tokens.css.
// Rule: nothing longer than 0.8 s, nothing hides content, everything has a reduced-motion state.
// One feel across the site: entrances take 0.8 s (--dur-enter) on power4.out, GSAP's name for the CSS --ease-out
// curve (a quint ease-out), and moves across the screen use power2.inOut (--ease-inout, a cubic).
export const T = {
  reveal: { y: 32, duration: 0.8, ease: 'power4.out', stagger: 0.08 },
  text: { duration: 0.8, ease: 'power4.out', stagger: 0.08 },
  clip: { duration: 0.8, ease: 'power2.inOut' },
  blur: { duration: 0.8, ease: 'power4.out', blur: 12 },
  count: { duration: 1.4, ease: 'power2.out' },
  lenisLerp: 0.1,                // measured on Expedia's Route 66 pages (Lenis 1.3.27): ~0.1 per 60 Hz frame
  start: 'top 88%',
};

// Direction: 1 for LTR, -1 for RTL. Every sideways movement multiplies by this.
export const dir = () => (document.documentElement.dir === 'rtl' ? -1 : 1);
export const isArabic = () => document.documentElement.lang === 'ar';

/* Lets a phone feel the hero's story (hero.js): the browser's side of src/lib/hero-feel.ts. Android only: iPhones give
   websites no way to vibrate, so there the button never shows. Chrome allows it only once the reader has tapped the
   page, and scrolling is not a tap: the button asks for that tap, and turns it off again. */
import { HERO_PHONE } from '../../data/hero-frames.ts';
import { RIP, feeler, pattern } from '../../lib/hero-feel.ts';
import { onChange } from '../../lib/on-change.ts';

const OFF = 'cs-still'; // kept for this visit: once turned off, it stays off when the reader comes back to the page
const NOTHING = { passed() {}, beat() {}, still() {}, stop() {} };

function turnedOff() {
  try { return sessionStorage.getItem(OFF) === '1'; } catch { return false; } // storage blocked: it starts on again
}
function remember(on) {
  try { if (on) sessionStorage.removeItem(OFF); else sessionStorage.setItem(OFF, '1'); } catch { /* storage blocked: the choice holds for this page only */ }
}

export function heroFeel(root) {
  const button = root.querySelector('[data-hero-feel]');
  if (!button || !navigator.vibrate) return NOTHING;
  const phone = feeler((pulses) => navigator.vibrate(pulses));
  const small = matchMedia(HERO_PHONE); // larger screens have no button to turn it off with
  let wanted = !turnedOff();
  let finger = false; // whether the page moves by the reader's own finger, and not by a link or a jump
  const allowed = () => wanted && small.matches && (navigator.userActivation?.hasBeenActive ?? true);
  const press = onChange((on) => button.setAttribute('aria-pressed', on));
  const still = () => { finger = false; phone.still(); };

  const onMove = () => { finger = true; };
  const onClick = (e) => {
    still(); // a tapped link may scroll the page past several rips
    if (button.contains(e.target)) {
      wanted = button.getAttribute('aria-pressed') !== 'true';
      remember(wanted);
      navigator.vibrate(wanted ? pattern(RIP) : 0); // a taste of it, or stop at once
    }
    press(allowed());
  };
  addEventListener('touchmove', onMove, { passive: true });
  document.addEventListener('click', onClick);
  press(allowed());
  button.hidden = false;
  return {
    passed(from, to) {
      if (!finger || !allowed()) return;
      press(true); // the page may have been unlocked by something other than a click
      phone.passed(from, to);
    },
    beat: phone.beat,
    still,
    stop() {
      still();
      removeEventListener('touchmove', onMove);
      document.removeEventListener('click', onClick);
      button.hidden = true;
    },
  };
}

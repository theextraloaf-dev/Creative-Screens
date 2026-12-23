import assert from 'node:assert/strict';
import { test } from 'node:test';
import { site } from '../config/site.ts';
import { quoteOnScreen, showToTop } from './phone-chrome.ts';

test('the quote bar steps aside for the quote form and comes back at the footer', () => {
  assert.equal(quoteOnScreen(null, 800), false, 'no form on the page');
  assert.equal(quoteOnScreen({ top: 700, bottom: 2400 }, 800), false, 'form still below');
  assert.equal(quoteOnScreen({ top: 100, bottom: 1800 }, 800), true, 'form on screen');
  assert.equal(quoteOnScreen({ top: -1400, bottom: 300 }, 800), false, 'form read, footer in view');
});

test('back to top: always after the first screen on desktop, only on the way up on phones', () => {
  const s = { y: 3000, viewport: 800, phone: true, goingUp: false, atQuote: false };
  assert.equal(showToTop(s), false, 'phone, reading down');
  assert.equal(showToTop({ ...s, goingUp: true }), true, 'phone, going up');
  assert.equal(showToTop({ ...s, goingUp: true, atQuote: true }), false, 'phone, at the form');
  assert.equal(showToTop({ ...s, phone: false, atQuote: true }), true, 'desktop');
  assert.equal(showToTop({ ...s, phone: false, y: 100 }), false, 'first screen');
});

test('every phone line dials the full number it shows', () => {
  for (const { display, tel } of site.phones) {
    assert.match(tel, /^\+968\d{8}$/);
    assert.ok(tel.endsWith(display.replace(/\D/g, '')) || tel === `+${display.replace(/\D/g, '')}`, display);
  }
});

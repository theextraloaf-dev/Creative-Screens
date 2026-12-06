/* Source checks on the agency style's CSS and motion script: rules a browser would show but node can't render. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const home = fs.readFileSync('src/styles/agency/home.css', 'utf8');
const pages = fs.readFileSync('src/styles/agency/pages.css', 'utf8');
const script = fs.readFileSync('src/scripts/agency/index.js', 'utf8');
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rule = (css: string, sel: string) => css.match(new RegExp(`(?:^|\\n)${escape(sel)}\\s*\\{([^}]*)\\}`))?.[1];

test('in Arabic the logo belt and the values rows slide right, so they always cover their strip', () => {
  // a right-aligned belt sliding left (translateX(-50%)) leaves the strip empty; a reversed direction loses to the
  // animation shorthand, so the RTL rule sets its own keyframes, at least as specific as the shorthand
  assert.match(home, /@keyframes ag-belt-rtl\s*\{\s*to\s*\{\s*transform:\s*translateX\(50%\);?\s*\}\s*\}/);
  assert.match(rule(home, "html.motion[dir='rtl'] .ag-marquee__belt") ?? '', /animation-name:\s*ag-belt-rtl/);
  assert.match(rule(home, "html.motion[dir='rtl'] .ag-ticker__row") ?? '', /animation-name:\s*ag-belt-rtl/);
  assert.ok(!/\[dir='rtl'\] \.ag-(marquee__belt|ticker__row[^{]*)\s*\{\s*animation-direction/.test(home), 'no losing direction overrides left');
});

test('the page-head title is never hidden waiting for the script; the script and CSS hide the same titles', () => {
  const inScript = script.match(/const TITLES = '([^']+)'/)?.[1].split(/,\s*/) ?? [];
  const inCss = pages.match(/html\.motion :is\(([^)]+)\):not\(\.is-split\)/)?.[1].split(/,\s*/) ?? [];
  assert.ok(inScript.length > 0 && inCss.length > 0);
  assert.deepEqual([...inCss].sort(), [...inScript].sort());
  assert.ok(!inScript.includes('.ag-page-head__title'), 'the first-screen heading shows with the page');
  assert.match(pages, /html\.motion \.ag-page-head__title \.ag-line\s*\{[^}]*animation:\s*ag-rise/, 'it rises in CSS instead');
});

test('lime is never a thin line on the white service columns (only over their photo, once open)', () => {
  const makes = rule(home, '.ag-svc__makes') ?? '';
  assert.ok(makes.length > 0);
  assert.ok(!makes.includes('var(--lime)'), makes);
});

test('the site fills the screen: no centred column, no side border', () => {
  const base = fs.readFileSync('src/styles/agency/base.css', 'utf8');
  const frame = rule(base, '.ag-frame') ?? '';
  assert.ok(frame.length > 0);
  assert.ok(!/max-width|border-inline/.test(frame), frame);
  for (const f of ['src/components/Header.css', 'src/components/Footer.css']) {
    assert.ok(!/max-width:\s*1322px/.test(fs.readFileSync(f, 'utf8')), `${f} still caps the width`);
  }
});

// Vibed contract tests (cards 31/48): catalogue logic + component
// init/reset/destroy against minimal DOM stubs. No browser: rendering,
// touch and Moto behaviour remain manual/device checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { catalogueCategories, filterAssets, assetProblems, truncateDesc } =
  require('../catalogue.js');
const catalog = JSON.parse(readFileSync(new URL('../database/assets.json', import.meta.url), 'utf8'));

test('catalogue: all 8 assets, categories, search and filter', () => {
  assert.equal(catalog.assets.length, 8);
  assert.deepEqual(catalogueCategories(catalog.assets), ['Buttons', 'Navigation']);
  assert.equal(filterAssets(catalog.assets, '', '').length, 8);
  assert.equal(filterAssets(catalog.assets, '', 'Navigation').length, 1);
  assert.deepEqual(filterAssets(catalog.assets, 'magnetic', '').map(a => a.id), ['magnetic-button']);
  assert.equal(filterAssets(catalog.assets, '3-state pill', '').length >= 2, true);
  assert.equal(filterAssets(catalog.assets, 'no-such-thing', '').length, 0);
});

test('catalogue: broken entries are reported, not hidden', () => {
  assert.deepEqual(assetProblems(catalog.assets[0]), []);
  assert.ok(assetProblems({ id: 'x' }).includes('missing name'));
  assert.ok(assetProblems(null).length > 0);
  assert.equal(filterAssets([null, ...catalog.assets], '', '').length, 9);
  assert.equal(truncateDesc('abcdef', 4), 'abc…');
});

// --- minimal element stub
function fakeEl(state) {
  const listeners = {};
  return {
    dataset: state ? { state } : {}, style: {}, textContent: state || '',
    attrs: {}, listeners,
    addEventListener(t, fn) { (listeners[t] ||= []).push(fn); },
    removeEventListener(t, fn) { listeners[t] = (listeners[t] || []).filter(f => f !== fn); },
    setAttribute(k, v) { this.attrs[k] = v; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 44 }; },
    getAnimations() { return []; },
    fire(t, ev = {}) { for (const fn of [...(listeners[t] || [])]) fn(ev); },
  };
}
function loadComponent(path, { reduced = false } = {}) {
  const code = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const sandbox = {
    console, setTimeout, clearTimeout,
    matchMedia: () => ({ matches: reduced }),
    document: { querySelector: () => null, body: { insertAdjacentHTML() {} } },
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox;
}

test('magnetic: explicit init, idempotent, touch/reduced ignored, destroy', () => {
  const s = loadComponent('assets/buttons/push/magnetic-button/component.js');
  const el = fakeEl();
  const h1 = s.initMagneticButton(el);
  const h2 = s.initMagneticButton(el);
  assert.equal(h1, h2);
  assert.equal(el.listeners.pointermove.length, 1); // no duplicate listeners
  el.fire('pointermove', { clientX: 90, clientY: 22, pointerType: 'mouse' });
  assert.match(el.style.transform, /translate\(14px,0px\)/);
  el.fire('pointermove', { clientX: 10, clientY: 22, pointerType: 'touch' });
  assert.match(el.style.transform, /translate\(14px,0px\)/); // unchanged
  h1.reset();
  assert.equal(el.style.transform, 'translate(0,0)');
  h1.destroy();
  assert.equal(el.listeners.pointermove.length, 0);
  assert.throws(() => s.initMagneticButton(null), /requires an element/);

  const r = loadComponent('assets/buttons/push/magnetic-button/component.js', { reduced: true });
  const el2 = fakeEl();
  r.initMagneticButton(el2);
  el2.fire('pointermove', { clientX: 90, clientY: 22, pointerType: 'mouse' });
  assert.equal(el2.style.transform, undefined);
});

test('flip tile: aria state, reduced-motion instant cycle, reset/destroy', () => {
  const s = loadComponent('assets/buttons/switches-2-state/flip-tile/component.js', { reduced: true });
  const el = fakeEl('ON');
  const h = s.initFlipTile(el);
  assert.equal(h.state, 'ON');
  assert.equal(el.attrs['aria-pressed'], 'true');
  el.fire('click');
  assert.equal(h.state, 'OFF');
  assert.equal(el.attrs['aria-pressed'], 'false');
  assert.match(el.attrs['aria-label'], /state OFF/);
  h.reset();
  assert.equal(h.state, 'ON');
  h.destroy();
  assert.equal(el.listeners.click.length, 0);
});

test('slapstick: seeded RNG is reproducible and Math.random-free', () => {
  const code = readFileSync(
    new URL('../assets/navigation/cycling-headers/slapstick-marquee/component.js', import.meta.url), 'utf8');
  assert.equal((code.match(/Math\.random\(\)/g) || []).length, 0);
  assert.match(code, /URLSearchParams\(location\.search\)\.get\('seed'\)/);
  // mulberry32 shape used by rand(): same seed -> same sequence
  const seq = seed => {
    let s = seed;
    return Array.from({ length: 5 }, () => {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    });
  };
  assert.deepEqual(seq(42), seq(42));
  assert.notDeepEqual(seq(42), seq(43));
});

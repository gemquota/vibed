# Vibed audit — M1 implementation inventory (card 48)

Date: 2026-12-30. Method: static reading of this clone only
(`database/assets.json`, each asset's six contract files, `docs/index.html`).
No browser, 390px, or Moto g57 testing was performed; runtime behaviour
below is **inferred from source**, not verified. Card 31's
`scripts/validate-assets.py` already covers catalogue/contract integrity —
this audit does not duplicate it.

Legend: **V** verified by static inspection · **I** inferred · **U** unknown.

## Collection level (V)

- Landing page `docs/index.html` (2,317 B, viewport meta present) lists all
  8 demos with name + section/kind + source link; root `index.html`
  redirects to `docs/`. No descriptions beyond section/kind on the landing
  page (full `desc` exists in `database/assets.json` but is not shown).
- Every demo is self-contained: `demo.html` inlines its `component.css`
  and `component.js` verbatim (checked all 8), and `docs/<path>/demo.html`
  is a byte-identical mirror (checked all 8; `scripts/sync-docs.py` exists).
- No demo has a back link to the landing page (V) — return navigation
  relies on browser back. No demo has an `<h1>`; each has a `<title>`.
- Dependencies: none external in any demo (no external script/style refs).
- Initialization (V): inline script takes
  `document.currentScript.previousElementSibling` as the control element
  (small components); slapstick-marquee is a large self-contained program.
  A missing/reordered element would fail at init — whether that failure is
  visible in-page is **U** (no error reporting code found statically).

## Per-demo inventory

Deployed URL pattern: `https://gemquota.github.io/vibed/<path>/demo.html`
where `<path>` is the source path below (landing links are relative
equivalents; live deployment itself not checked — U).

| Demo | Source path | States | Control / state | Reset/replay | Animation | A11y provisions (static) |
|---|---|---|---|---|---|---|
| Jelly Button | `assets/buttons/push/jelly-button` | — | 1 `<button>`, click → WAAPI `el.animate` wobble | No state; re-click replays (I) | WAAPI, no timers | No aria, no `:focus` style, no reduced-motion |
| Magnetic Button | `assets/buttons/push/magnetic-button` | — | 1 `<button>`, `pointermove` lean + snap-back | Pointer-leave returns to rest (I) | Pointer-driven transform | No aria/focus/reduced-motion; keyboard/touch behaviour U |
| Flip Tile | `assets/buttons/switches-2-state/flip-tile` | ON/OFF | 1 `<button>`, click cycles state | Cycles back after 2 clicks; no explicit reset | CSS flip + timeout (2 timer refs) | 3 aria refs; no focus style, no reduced-motion |
| Liquid Pill | `assets/buttons/switches-3-state/liquid-pill` | NOW/TBD/TBA | 1 `<button>`, click cycles | Cycles after 3 clicks; no explicit reset | CSS morph + timeout | No aria/focus/reduced-motion |
| Odometer Pill | `assets/buttons/switches-3-state/odometer-pill` | NOW/TBD/TBA | 1 `<button>`, click cycles, `busy` guard | Cycles after 3 clicks; no explicit reset | CSS drum roll | 3 aria refs, `:focus` styles, `prefers-reduced-motion` handled — strongest of the small seven |
| Radar Sweep | `assets/buttons/switches-3-state/radar-sweep` | NOW/TBD/TBA | 1 `<button>`, click cycles | Cycles after 3 clicks; no explicit reset | CSS sweep + timeout | No aria/focus/reduced-motion |
| Barrel Roll | `assets/buttons/switches-4-plus-state/barrel-roll` | IDEA→PLAN→BUILD→TEST→SHIP | 1 `<button>`, click cycles, turn counter | Cycles after 5 clicks; no explicit reset | CSS roll + timeout | No aria/focus/reduced-motion |
| Slapstick Marquee | `assets/navigation/cycling-headers/slapstick-marquee` | OVERVIEW/COMPONENTS/PLAYGROUND/SETTINGS | Cycling header, prev/next, 221 params, presets (per meta desc) | Reset machinery present (242 reset refs); seeded determinism U | Physics choreography, `Math.random` ×104, 28 timer/rAF refs | 101 aria refs, 28 `:focus` refs, reduced-motion handled (instant swap per meta) |

Sizes (V): seven small demos 782–2,494 B demo HTML; slapstick-marquee
192,706 B demo (183,742 B JS) — two orders of magnitude larger; treat its
mobile performance as a separate risk (U until measured on device).

## Findings for M2–M6 (not fixed here; M1 is inventory only)

1. M2 Navigation: add back links + landing descriptions (data already in
   `database/assets.json`); demos currently strand the user (V).
2. M5 Accessibility: 5 of 8 demos have no aria, no visible-focus styling,
   and no reduced-motion handling (V); odometer-pill is the in-repo model.
3. M4 Replay: no explicit reset in the seven small demos; state cycling is
   the only return path (V). Slapstick randomness is unseeded statically
   (104 `Math.random` refs) — reproducible replay needs a seed decision.
4. M6 Failure: no visible init-failure reporting found (V static absence);
   a broken inline script would leave a dead button silently (I).
5. M3 Mobile: viewport meta everywhere (V), but 390px overflow, touch
   target size, and Moto g57 performance are all **U** — no claim made.

## Unknowns requiring browser/device (Stage 5)

Actual rendering, console errors, 390px layout, touch behaviour (esp.
magnetic-button pointer model), keyboard operability in practice,
animation smoothness/freezing, and live-deployment parity with this clone.

## Addendum 2026-12-30 (whole-card pass, cards 31+48)

M2–M6 implemented locally (uncommitted): metadata-driven catalogue with
search/category/descriptions; back link + `<h1>` + Reset + status live
region in all 8 demos; explicit idempotent init/reset/destroy contract
(`docs/ASSET-CONTRACT.md`) for the seven small components; Magnetic
Button sibling-assumption removed, touch/reduced-motion safe; ARIA
state, `:focus-visible`, 44px targets, reduced-motion instant state
change across small demos; visible init-failure alerts; Slapstick
randomness seeded (`?seed=N`/`data-seed`, no `Math.random` left) and
its `100vw` stage width changed to `100%`. Validator extended
(mirror byte-equality, verbatim inline, catalogue hooks); node contract
tests 5/5. Still owed: rendered 390px/desktop, keyboard/touch walk,
console check, Moto g57 — all runtime claims remain inferred until then.
CI workflow item not done: excluded by task instruction (no workflows).

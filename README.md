# vibed

Library of vibe-coded UI assets for reuse in future projects. Each asset is a
real, working component with source, a self-contained demo, metadata and a
build-from-scratch prompt. The Vibed space is the browsing/copying front-end;
this repo is the source of truth.

## Taxonomy
Switches are split by state count, because the mechanism encodes it:
- **Switches — 2-State**: front/back mechanisms (flip tile). A third state has no face to live on.
- **Switches — 3-State**: three colour/position-coded states (odometer, liquid, radar).
- **Switches — 4+ State**: N-face mechanisms (barrel roll: IDEA → PLAN → BUILD → TEST → SHIP).
- **Navigation / Cycling Headers**: not switches — a wide title stage with
  ◀ ▶ arrows cycling pages/stages (page switcher). Needs horizontal real
  estate so the animation can elaborate.

## Layout
- `database/assets.json` — database of all asset objects (taxonomy + metadata)
- `assets/<section>/<subsection>/<asset>/` — `demo.html`, `component.css`,
  `component.js`, `meta.json`, `prompt.md`, `README.md`

## Assets
| Asset | Section | Kind | Description |
|---|---|---|---|
| [Odometer Pill](assets/buttons/switches-3-state/odometer-pill) | Buttons / Switches — 3-State | 3-state switch | Ultra-minimalist pill, exactly 3 characters. Each letter is an independent drum rolling through the alphabet to its target, staggered, with anticipation squash, speed blur and a clicky overshoot settle. NOW white-on-black, TBD black-on-grey, TBA grey-on-white. |
| [Flip Tile](assets/buttons/switches-2-state/flip-tile) | Buttons / Switches — 2-State | 2-state switch | A tile has two faces, so this is a 2-state switch: the whole pill flips front-to-back like a split-flap tile, letters swap at the edge-on moment, landing with a spring settle and shadow squash. ON white-on-black, OFF grey-on-white. |
| [Barrel Roll](assets/buttons/switches-4-plus-state/barrel-roll) | Buttons / Switches — 4+ State | 4+ state switch | A barrel has as many faces as you cut into it, so this is a 4+ state switch: each change rolls the barrel a full turn to the next stage (demo: IDEA → PLAN → BUILD → TEST → SHIP), letter faces passing over the top. |
| [Slapstick Marquee](assets/navigation/cycling-headers/slapstick-marquee) | Navigation / Cycling Headers | cycling header / page switcher | Not a switch — a cycling header (page switcher): a wide title stage with ◀ ▶ arrows. Tap an arrow and the title letters bolt offstage Three-Stooges style, bump into each other, a hook drags the stragglers off, and a sideways T pushes the next page title in before retracting. Needs horizontal real estate; the long animation is the point. |
| [Liquid Pill](assets/buttons/switches-3-state/liquid-pill) | Buttons / Switches — 3-State | 3-state switch | Pill melts and re-forms: gooey scale morph, letters blur-melt into the next state, surface tension snap on landing. |
| [Radar Sweep](assets/buttons/switches-3-state/radar-sweep) | Buttons / Switches — 3-State | 3-state switch | A radar sweep passes over the pill on change; letters are revealed by the sweep line, blip ring pulses on lock. |
| [Jelly Button](assets/buttons/push/jelly-button) | Buttons / Push | push button | Push button with jelly wobble on press and release; squash, stretch, damped oscillation. |
| [Magnetic Button](assets/buttons/push/magnetic-button) | Buttons / Push | push button | Button leans toward the pointer within a radius and snaps back with spring overshoot on leave. |

## Adding an asset
Create the folder with the six files above and append its object to
`database/assets.json`. Classify switches by the state count the mechanism
actually supports. Keep demos dependency-free and reduced-motion safe.

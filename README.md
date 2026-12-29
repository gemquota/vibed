# vibed

Library of vibe-coded UI assets for reuse in future projects. Each asset is a
real, working component with source, a self-contained demo, metadata and a
build-from-scratch prompt. The Vibed space is the browsing/copying front-end;
this repo is the source of truth.

## Layout
- `database/assets.json` — database of all asset objects (taxonomy + metadata)
- `assets/<section>/<subsection>/<asset>/` — `demo.html`, `component.css`,
  `component.js`, `meta.json`, `prompt.md`, `README.md`

## Assets
| Asset | Section | Kind | Description |
|---|---|---|---|
| [Odometer Pill](assets/buttons/switches/odometer-pill) | Buttons / Switches | 3-state switch | Ultra-minimalist pill, exactly 3 characters. Each letter is an independent drum rolling through the alphabet to its target, staggered, with anticipation squash, speed blur and a clicky overshoot settle. NOW white-on-black, TBD black-on-grey, TBA grey-on-white. |
| [Flip Tile](assets/buttons/switches/flip-tile) | Buttons / Switches | 3-state switch | The whole pill flips like a tile on a split-flap board; letters swap at the edge-on moment, landing with a spring settle and shadow squash. |
| [Barrel Roll](assets/buttons/switches/barrel-roll) | Buttons / Switches | 3-state switch | Three-state word mounted on a rolling barrel; each change rolls the barrel a full turn with letter faces passing over the top. |
| [Slapstick Marquee](assets/buttons/switches/slapstick-marquee) | Buttons / Switches | 3-state switch | Tongue-in-cheek old-school marquee: first letter runs off, the others react late, bump into each other Three-Stooges style, a hook pulls them offstage and a sideways T pushes the next three into place before retracting. |
| [Liquid Pill](assets/buttons/switches/liquid-pill) | Buttons / Switches | 3-state switch | Pill melts and re-forms: gooey scale morph, letters blur-melt into the next state, surface tension snap on landing. |
| [Radar Sweep](assets/buttons/switches/radar-sweep) | Buttons / Switches | 3-state switch | A radar sweep passes over the pill on change; letters are revealed by the sweep line, blip ring pulses on lock. |
| [Jelly Button](assets/buttons/push/jelly-button) | Buttons / Push | push button | Push button with jelly wobble on press and release; squash, stretch, damped oscillation. |
| [Magnetic Button](assets/buttons/push/magnetic-button) | Buttons / Push | push button | Button leans toward the pointer within a radius and snaps back with spring overshoot on leave. |

## Adding an asset
Create the folder with the six files above and append its object to
`database/assets.json`. Keep demos dependency-free and reduced-motion safe.

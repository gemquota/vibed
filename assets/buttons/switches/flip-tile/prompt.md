# Build prompt — Flip Tile

Build this UI component from scratch, self-contained, no dependencies.

## What it is
The whole pill flips like a tile on a split-flap board; letters swap at the edge-on moment, landing with a spring settle and shadow squash.

## Requirements
- Kind: 3-state switch; states cycle NOW → TBD → TBA
- Works with tap/click, keyboard focus visible, aria-label announces state.
- Respect prefers-reduced-motion (instant swap, no animation).
- Black/grey/white palette only unless the host project spec says otherwise.
- Animation must feel clicky/satisfying: anticipation, overshoot, settle — not linear.
- Single-file demo plus separate component.css / component.js.
- Verify at 390px and 1440px; no layout shift outside the component.

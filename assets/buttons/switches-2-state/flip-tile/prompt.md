# Build prompt — Flip Tile

Build this UI component from scratch, self-contained, no dependencies.

## What it is
A tile has two faces, so this is a 2-state switch: the whole pill flips front-to-back like a split-flap tile, letters swap at the edge-on moment, landing with a spring settle and shadow squash. ON white-on-black, OFF grey-on-white.

## Requirements
- Kind: 2-state switch (front/back faces only — a third state has no face to live on); states toggle ON ⇄ OFF
- Black/white palette only unless the host project spec says otherwise.
- Works with tap/click, keyboard focus visible, aria-label announces state.
- Respect prefers-reduced-motion (instant swap, no animation).
- Animation must feel clicky/satisfying: anticipation, overshoot, settle — not linear.
- Single-file demo plus separate component.css / component.js.
- Verify at 390px and 1440px; no layout shift outside the component.

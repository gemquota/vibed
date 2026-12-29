# Build prompt — Jelly Button

Build this UI component from scratch, self-contained, no dependencies.

## What it is
Push button with jelly wobble on press and release; squash, stretch, damped oscillation.

## Requirements
- Kind: push button
- Works with tap/click, keyboard focus visible, aria-label announces state.
- Respect prefers-reduced-motion (instant swap, no animation).
- Black/grey/white palette only unless the host project spec says otherwise.
- Animation must feel clicky/satisfying: anticipation, overshoot, settle — not linear.
- Single-file demo plus separate component.css / component.js.
- Verify at 390px and 1440px; no layout shift outside the component.

# Build prompt — Barrel Roll

Build this UI component from scratch, self-contained, no dependencies.

## What it is
A barrel has as many faces as you cut into it, so this is a 4+ state switch: each change rolls the barrel a full turn to the next stage (demo: IDEA → PLAN → BUILD → TEST → SHIP), letter faces passing over the top.

## Requirements
- Kind: 4+ state switch; N faces around a barrel, demo stages IDEA → PLAN → BUILD → TEST → SHIP, shade lightens per stage
- State count is a parameter, not fixed at three.
- Works with tap/click, keyboard focus visible, aria-label announces state.
- Respect prefers-reduced-motion (instant swap, no animation).
- Animation must feel clicky/satisfying: anticipation, overshoot, settle — not linear.
- Single-file demo plus separate component.css / component.js.
- Verify at 390px and 1440px; no layout shift outside the component.

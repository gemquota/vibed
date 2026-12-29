# Build prompt — Slapstick Marquee

Build this UI component from scratch, self-contained, no dependencies.

## What it is
Not a switch — a cycling header (page switcher): a wide title stage with ◀ ▶ arrows. Tap an arrow and the title letters bolt offstage Three-Stooges style, bump into each other, a hook drags the stragglers off, and a sideways T pushes the next page title in before retracting. Needs horizontal real estate; the long animation is the point.

## Requirements
- Kind: cycling header / page switcher (Navigation), NOT a switch
- Wide stage (min ~560px desktop, full-width phone) flanked by ◀ ▶ arrow buttons; dots show page position
- Pages cycle both directions with wrap; animation direction follows travel direction
- Long slapstick sequence (~2s): letters react late, bump, bolt offstage, hook drags stragglers, sideways T pushes next title in, retracts
- Works with tap/click, keyboard focus visible, aria-label announces state.
- Respect prefers-reduced-motion (instant swap, no animation).
- Animation must feel clicky/satisfying: anticipation, overshoot, settle — not linear.
- Single-file demo plus separate component.css / component.js.
- Verify at 390px and 1440px; no layout shift outside the component.

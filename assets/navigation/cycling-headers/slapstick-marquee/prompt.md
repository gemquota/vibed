# Build prompt — Slapstick Marquee

Build this UI component from scratch, self-contained, no dependencies.

## What it is
Not a switch — a cycling header (page switcher) with full procedural Three-Stooges physics: first letter steps to the platform edge, jumps down, bumbles with a bouncing alternating-tilt gait, mirrors around and yells (others jump/tremble, randomised), followers walk faster and accelerate into a traffic-pileup collision, a hook wraps/squishes/drags the jumble offscreen while the next title is pushed in squished with heels dug in, reacts to the hook yanking back, then an incinerator glow flares offstage — non-tremblers jump/tremble, tremblers slump, all stand straight. Wide stage, ◀ ▶ arrows, dots.

## Requirements
- Kind: cycling header / page switcher (Navigation), NOT a switch
- Wide stage flanked by ◀ ▶ arrows; dots show page position; wrap both directions, animation mirrors with direction
- All walks physics-based/procedural with randomised variation: gait bounce + alternating tilt, gravity jumps, tremble decay, pileup collisions
- Sequence: edge step → jump down → bumble → mirror/yell (others jump+tremble in time) → followers faster, accelerating, leader slower → pileup → hook wrap/squish/drag off + incoming pushed in squished/heels-in simultaneously → hook yank-back reactions → incinerator glow → jump/tremble or slump → stand straight
- Respect prefers-reduced-motion (instant swap)
- Verify at 390px and 1440px

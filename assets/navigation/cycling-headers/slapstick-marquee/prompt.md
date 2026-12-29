# Build prompt — Slapstick Marquee

Build this UI component from scratch, self-contained, no dependencies.

## What it is
Not a switch — a cycling header (page switcher) with full procedural Three-Stooges physics and deliberately slow pacing (~14s, customisable): the exit-side end letter (rightmost going next) steps to the platform edge, jumps down, bumbles with a bouncing alternating-tilt gait, mirrors around and yells three times (! pops, escalating, no brackets) — at each yell a random ~33% of the remaining letters start walking from random places in the word, the rest jump/tremble in time. Followers walk slightly faster immediately and gain speed as they near the leader, who turns back around after the third yell and continues slightly slower, until a traffic-pileup collision. A hook wraps/squishes/drags the jumble offscreen while the next title is pushed in squished with heels dug in, stops leaning as it is pushed up into place, reacts to the hook yanking back (pushed up = stop leaning), then a furnace opens offscreen in the dark — stage darkens, glow spills flickering from beyond the exit edge — non-tremblers jump/tremble, tremblers slump, all stand straight. Wide stage, ◀ ▶ arrows, dots.

## Requirements
- Kind: cycling header / page switcher (Navigation), NOT a switch
- Wide stage flanked by ◀ ▶ arrows; dots show page position; wrap both directions, animation mirrors with direction
- Customisation parameters on the root: data-speed (default 0.75, live-adjustable), data-tremble, data-glow; demo exposes sliders for all three
- All walks physics-based/procedural with randomised variation: gait bounce + alternating tilt, gravity jumps, tremble decay, pileup collisions
- Sequence: edge step → jump down → bumble → mirror → yell ×3, each launching a random ~33% wave → leader resumes slower, followers accelerate → pileup → hook wrap/squish/drag off + incoming pushed in squished/heels-in simultaneously, leaning releases on arrival → hook yank-back reactions → furnace glow from offscreen in the dark → jump/tremble or slump → stand straight
- Clicking an arrow mid-sequence fast-forwards; respect prefers-reduced-motion (instant swap)
- Verify at 390px and 1440px

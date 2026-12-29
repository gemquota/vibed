# Build prompt — Slapstick Marquee

Build this UI component from scratch, self-contained, no dependencies.

## What it is
Not a switch — a cycling header (page switcher) with full procedural Three-Stooges physics and deliberately slow pacing (customisable): the exit-side end letter (rightmost going next) steps to the end of a platform barely longer than the word, peers down, drops only to the bottom of the line area (not a second row), bumbles to the exit end of the line with a bouncing alternating-tilt gait, mirrors around and yells three times — one small ! flicking on, shaking slightly, flicking off, the letter shaking in time. At each yell a random ~33% of the remaining letters run along the platform to its end (some peering down first), drop the same small distance and run for the exit end; the rest jump/tremble in time. Followers gain speed as they near the leader, who turns back around after the third yell and continues slightly slower, until a traffic-pileup collision at the exit end. A hook wraps/squishes/drags the jumble offscreen while the next title is pushed in squished with heels dug in, stops leaning as it is pushed up into place, reacts to the hook yanking back (pushed up = stop leaning), then a faint furnace glow shines in from offscreen where the old letters went — from a vertical region only as tall as the character row — non-tremblers jump/tremble, tremblers slump, all stand straight. Wide stage, ◀ ▶ arrows, dots.

## Requirements
- Kind: cycling header / page switcher (Navigation), NOT a switch; give it as much horizontal room as possible
- Wide stage flanked by slim ◀ ▶ arrows; dots show page position; wrap both directions, animation mirrors with direction
- Customisation parameters on the root, all live-adjustable, demo sliders for each: data-speed, data-tremble, data-furnace-brightness, data-furnace-distance (how far the glow reaches in, as a fraction of stage width), data-speedup (click-again fast-forward factor), data-lockout (initial ms the arrows are greyed out and cannot speed the sequence up)
- All walks physics-based/procedural with randomised variation: gait bounce + alternating tilt, gravity jumps, tremble decay, pileup collisions (only among letters that have dropped off the platform)
- Sequence: edge step → peer down → small drop → bumble to exit end → mirror → yell ×3, each launching a random ~33% wave that runs to the platform end, some peering down, drops and runs to the exit end → leader resumes slower, followers accelerate → pileup → hook wrap/squish/drag off + incoming pushed in squished/heels-in simultaneously, leaning releases on arrival → hook yank-back reactions → faint row-height furnace glow from offscreen → jump/tremble or slump → stand straight
- Clicking an arrow mid-sequence fast-forwards by data-speedup, except during the initial data-lockout greyed-out window; respect prefers-reduced-motion (instant swap)
- Verify at 390px and 1440px

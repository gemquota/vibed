/* Slapstick Marquee — cycling header / page switcher.
   Procedural physics choreography (Three Stooges), all randomised:
   1. The exit-side end letter (rightmost going next) steps to the end of
      a platform barely longer than the word and steps off: a barely-any-
      height drop (platform-height, default 7px) to the bottom of the line
      area, no hop up. It bumbles (bouncing gait, alternating tilt) to a
      stop well on-screen (stop-margin) — the pileup never leaves the
      stage on its own; the hook is needed.
   2. It mirrors around and yells (yells param, default three times), with a real delay between
      yells (yell-gap): one plain ! above its head — no circle, low
      saturation, pulsing saturation + brightness, only ever one at a
      time — the letter shaking in time. The others jump in time and
      tremble; at each yell a random ~33% of them run along the platform
      to its end, hopping over letters still standing in the way, step off
      the same small drop and run for the exit end.
   3. Followers gain speed as they close on the leader, who turns back
      around after the third yell and continues slightly slower, until
      the traffic pileup: actual collisions throughout — every letter is
      an AABB body (de-penetration + impulse, restitution, friction,
      spin, squash, per-letter mass), jammed against the leader on-screen.
   4. The vaudeville hook comes out promptly, shaft extending offscreen:
      it slides in overhead from the exit side, passes just past the
      leftmost letter of the pileup, lowers behind the group and pulls
      back slightly faster than it came in (hook-pull-boost), dragging
      the jumble off with stroke-capsule collisions + a capture spring.
      Each letter has a small chance to slip the grip (slip-chance): the
      hook exits, comes back for a second yank at the stragglers, and a
      third if needed (guaranteed grip on the last). Simultaneously the
      next title is pushed in (incoming-delay after the first yell) by a
      sideways T whose shaft also extends
      offscreen — squished, heels dug in, leaning releases as it arrives.
   5. The hook yanks back overhead across the new title, tip grazing:
      reactions only on actual stroke contact, gentle capped impulse —
      its back never wipes the new letters out. Then a faint furnace
      glow from offscreen (row-height vertical region): non-tremblers
      may jump from the light and tremble, tremblers slump, all stand
      straight.
   Whimsy defaults to 0 and adds one theatrical mechanic per notch:
   20 false start + extra peer-downs · 40 double-take + domino ripple ·
   60 pileup pop-out + backwards incoming letter · 80 struggle beat +
   heel-dig shuffle · 100 furnace dip-and-flare + escape attempt.
   166 parameters (content, stage, choreography, timing, physics,
   hook, furnace, visibility, slapstick mechanics, advanced) are data-* attributes
   on the root; the demo builds grouped
   collapsible controls with tap-tooltips from the same definitions.
   Presets sit first, above four modules: one ULTRA parameter on a
   0..100 scale (0 = nothing — every expressive parameter at its
   minimum, no actions; 25 = Barely Alive; 65 = the slightly
   excessive default; 100 = insanely broken — every expressive
   maximum, every action; in between it drives the supers +
   checklist along a physically-coupled curve, blending to the
   literal minima/maxima at the two ends while clock/solver/timing/
   speed/font stay playable). Every preset carries an ultra value
   plus its nested supers, checklist on/off set and pacing/hook
   sub-parameters, so a preset is a complete profile, not just a
   number. Then an action checklist (every distinct thing the
   letters/hook/pusher can do), whimsy + nine other super
   parameters that between them control all 166 sub-parameters by
   their relationships plus the checklist toggles (whimsy enables
   actions as it crosses thresholds), and an everything override
   (every parameter at its lowest-to-highest position) that editing
   any super parameter resets back to the super results first.
   Editing anything below ultra releases it. Pileup pacing: a
   follower that jams into the pile stops walking (no running on
   the spot, no sustained-contact dust), pileup beats overlap, and
   the hook is not held back by the incoming title.
   Letters collide as their actual glyph ink (6 slice boxes per
   letter), the hook comes out/pulls/retracts much faster, gripped
   letters may jump-dodge the pull, run away, get caught by a hook
   lunge, and one may return from offstage to mock the hook.
   Push-in timing is auto-derived from how long the old letters
   stay on screen, with comedic overlap.
   Clicking an arrow mid-sequence speeds it up by data-speedup.
   Reduced motion: instant swap (preference changes apply live).
   ArrowLeft/ArrowRight cycle too. Layout parameters changed
   mid-sequence are queued (marked in the controls) and applied when
   the sequence ends. Choreography waits run on the physics sim clock,
   so combined extremes (substep rate / frame cap / velocity / speed)
   dilate time instead of tunnelling or desyncing; every wait has a
   recovery if its condition never lands. Every numeric parameter's
   min, max and default lie on its slider step lattice, so endpoints
   and defaults are exactly reachable. */
const DEFS=[
 /* group, key, label, min, max, step, default, unit, tooltip.
    Step invariant: min, max AND default all lie on the step lattice
    (min + k*step), so every endpoint and every default is exactly
    reachable/restorable from its slider.
    Trimmed twice, 25% each time: 295 -> 221 -> 166. Removed as
    controls and hardcoded at their old defaults in the
    choreography: micro jitter/threshold/geometry gains, solver
    internals (iterations, substep rate, timeout gain, hook stroke
    radius), hook geometry offsets (over/grip height, reach, target
    bias, entry/clear distances), spring/damping micro-gains
    (rotation/mirror/slump, capture damping/accel cap), gait
    hop/tilt/rate (bounce + frequency remain), peer tilt/hold, jam
    detection, furnace envelope caps, tremble cap/rotation. What is
    left is what changes the show when you move it. */
 ['Content','titles','page titles',null,null,null,'OVERVIEW, COMPONENTS, PLAYGROUND, SETTINGS','','Comma-separated page titles the header cycles through. Edit and tap away to apply.'],
 ['Content','fontSize','font size',0,40,1,0,'px','Letter size: 0 = auto (scales with stage width), otherwise 14-40px. Auto-shrinks so the longest title always fits the stage.'],
 ['Content','letterSpacing','letter spacing',0,.3,.01,.14,'em','Space between letters, in em.'],
 ['Content','dotStyle','dot style',null,null,null,'dots','','Page indicator under the stage: dots, bars, numbers or none.'],
 ['Stage','stageHeight','stage height',150,260,2,172,'px','Height of the stage box. Taller stage = letter row sits lower with more headroom for jumps and the hook.'],
 ['Stage','stageColor','stage colour',null,null,null,'#ffffff','','Stage background colour (lower band is a shade of it).'],
 ['Stage','letterColor','letter colour',null,null,null,'#111111','','Colour of the letters, hook and T pusher.'],
 ['Stage','platformColor','platform colour',null,null,null,'#111111','','Colour of the platform plank.'],
 ['Stage','platformHeight','platform height',0,24,1,7,'px','How far letters drop stepping off the platform. Default 7px — barely any height.'],
 ['Stage','platformWidth','platform width',0,1,.05,.5,'chars','Extra platform per side, in characters: 0 = same as the word, 1 = one full char.'],
 ['Choreography','speed','speed',.35,2,.05,.85,'x','Overall sequence speed.'],
 ['Choreography','speedup','click speedup',1,4,.25,2.5,'x','Clicking an arrow mid-sequence multiplies speed by this. No lockout.'],
 ['Choreography','whimsy','whimsy',0,100,1,0,'','Super parameter, continuous 0-100. Notches 20/40/60/80/100 each enable checklist actions (false start, double-take + domino, pop-out + backwards letter, struggle + heel-dig, furnace flare + escape); in between it scales every mechanic, yell, peer, gait and tremble parameter. Default 0.'],
 ['Choreography','yellGap','yell gap',200,2000,50,550,'ms','Delay between the three yells.'],
 ['Choreography','yellSize','! size',10,36,1,20,'px','Size of the plain ! above the leader. No circle, ever.'],
 ['Choreography','yellSaturation','! saturation',0,100,5,45,'%','Colour saturation of the !; it pulses saturation + brightness once per yell.'],
 ['Choreography','peerChance','peer chance',0,1,.05,.45,'','Chance a letter peers down before stepping off. 0 = nobody peers, at any whimsy (whimsy 20 keeps the false start).'],
 ['Choreography','bumbleSpeed','bumble speed',40,160,1,80,'px/s','Leader walking speed. Followers start faster and gain.'],
 ['Choreography','followerGain','follower gain',.55,2.2,.05,1,'x','How hard followers accelerate into the pileup.'],
 ['Choreography','stopMargin','pileup stop',40,100,2,84,'px','How far from the exit edge the leader stops, so the pileup stays on-screen and the hook is needed. Capped on narrow stages so the leader can still step off the platform.'],
 ['Choreography','incomingDelay','incoming delay offset',0,4000,100,1200,'ms','Offset around the AUTO push-in delay: the delay itself is derived from how long the old letters stay on screen (yells + follower run + pileup beats + hook entry, minus comedic overlap so the new title arrives during the drag). 1200 = exactly auto; higher = pushed later, lower = earlier / more overlap.'],
 ['Choreography','incomingSquish','incoming squish',.4,1,.01,.72,'×','How squished incoming letters are while pushed. Lower = more compressed, springs back on arrival.'],
 ['Choreography','incomingBounce','incoming bounce',0,.05,.001,.011,'','Stick-slip skid while pushed in. 0 = smooth glide, higher = juddering bounce.'],
 ['Choreography','tPusherSpeed','T pusher speed',.45,2.5,.05,1,'x','How fast the T pusher shoves the next title in.'],
 ['Choreography','yellCount','yells',1,6,1,3,'','How many times the leader yells. Each yell sends the next wave of followers running.'],
 ['Choreography','yellLeanGain','yell lean',0,2,0.05,1,'x','How far the leader leans back and in while yelling.'],
 ['Choreography','yellStretchGain','yell stretch',0,2.5,0.05,1,'x','Squash-and-stretch of the leader while yelling.'],
 ['Choreography','yellJumpGain','yell jump',0,2.5,0.05,1,'x','How high the others jump at each yell.'],
 ['Choreography','approachSpeedFactor','approach speed',0,1,0.02,0.5,'x stage','Leader speed walking to the platform edge, as a fraction of stage width.'],
 ['Choreography','bumbleTopSpeed','bumble top speed',50,420,2,210,'px/s','Leader top speed while bumbling to the stop point.'],
 ['Choreography','bumbleAccel','bumble accel',30,800,10,270,'px/s2','Leader acceleration while bumbling.'],
 ['Choreography','resumeSpeedGain','resume speed',0.2,2.2,0.05,1,'x','Leader speed resuming after the yells, relative to bumble speed.'],
 ['Choreography','followerSpeedGain','follower base speed',0.3,2.6,0.05,1,'x','Follower base running speed relative to the leader bumble.'],
 ['Choreography','followerCapSpeed','follower cap',110,560,5,290,'px/s','Follower top speed charging into the pileup.'],
 ['Choreography','followerRunSpeed','follower run speed',80,480,5,235,'px/s','Follower speed running along the ground to the pileup.'],
 ['Choreography','pileupGain','pileup gain',0.1,3.6,0.05,1.35,'x','How hard followers accelerate as they close on the pileup.'],
 ['Choreography','incomingDuration','push-in duration',900,9500,100,4200,'ms','Base time the T pusher takes to shove the next title in (before T pusher speed).'],
 ['Choreography','incomingLean','incoming lean',0,22,0.5,8.5,'deg','Heels-dug lean of incoming letters while pushed.'],
 ['Choreography','incomingBunch','incoming bunching',0,1,0.01,0.55,'','How bunched together incoming letters start offstage.'],
 ['Choreography','staggeredEntrance','staggered entrance',0,1,0.02,0,'','Extra per-letter stagger as the next title is pushed in: letters arrive one by one. 0 = as before.'],
 ['Choreography','pusherImpact','pusher impact',0,1,0.02,0,'','Thump when the pushed-in title arrives: squash, dust and a hop. 0 = off.'],
 ['Choreography','pusherRecoil','pusher recoil',0,1,0.02,0,'','Title bounces back against the T pusher on arrival, then settles. 0 = off.'],
 ['Choreography','teeRetractTime','T retract time',0,1600,20,420,'ms','How long the T pusher takes to retract after arrival.'],
 ['Choreography','letterStubbornness','letter stubbornness',0,1,0.02,0,'','Followers dawdle before obeying a yell. 0 = instant obedience.'],
 ['Choreography','edgeAvoidance','edge avoidance',0,1,0.02,0,'','Letters shy away from the exit edge before the hook comes. 0 = off.'],
 ['Choreography','titleExitEase','title exit ease',-1,1,0.05,0,'','Easing of the hook drag exit: negative = snatch away fast, positive = slow build. 0 = as before.'],
 ['Choreography','whimsySlowdown','whimsy slowdown',0,1,0.02,0.3,'','Extra slowdown per 100 whimsy, to fit the added beats.'],
 ['Choreography','whimsyBeatGain','whimsy beat time',0,3,0.05,1,'x','Duration of whimsy beats (false start, double-take, pop-out, shuffle).'],
 ['Choreography','whimsyJumpGain','whimsy jump',0,2.5,0.05,1,'x','Jump height in whimsy beats (pop-out, domino, backwards letter, struggle, escape).'],
 ['Choreography','falseStartGain','false-start speed',0,2.5,0.05,1,'x','Leader speed backing up and re-approaching in the whimsy-20 false start.'],
 ['Choreography','struggleChance','struggle chance',0,1,0.02,0.6,'','Chance a gripped letter jumps struggling in the scoop (whimsy 80).'],
 ['Choreography','stragglerJumpChance','straggler jump chance',0,1,0.02,0.5,'','Chance a slipped straggler jumps while cowering.'],
 ['Choreography','escapeChance','escape chance',0,1,0.02,1,'','Chance the whimsy-100 escape attempt happens mid-drag.'],
 ['Choreography','jumpDodgeAttemptChance','jump-dodge attempt',0,1,0.01,0.35,'','Chance a gripped letter tries to jump-dodge the hook pull. Never on the final yank, so the sequence always clears.'],
 ['Choreography','jumpDodgeSuccessChance','jump-dodge success',0,1,0.01,0.45,'','Chance a jump-dodge actually escapes the grip — then the hook may lunge to catch it.'],
 ['Choreography','runAwayDelay','run-away delay',0,2400,10,350,'ms','How long a slipped or dodged letter cowers before running away from the hook.'],
 ['Choreography','runAwaySpeed','run-away speed',40,460,5,195,'px/s','Speed letters run away from the hook toward the entry side.'],
 ['Choreography','runAwayAccel','run-away accel',60,1600,10,540,'px/s2','How fast runaway letters accelerate.'],
 ['Choreography','mockReturnChance','mock-return chance',0,1,0.02,0.5,'','Chance a cleared letter returns from off the entry side to mock the hook before leaving again.'],
 ['Choreography','mockDuration','mock duration',300,3200,50,1150,'ms','How long the mocking letter stays to gloat before leaving again.'],
 ['Timing','titleHoldTime','title hold',0,3200,50,0,'ms','Pause after clicking before the leader sets off. 0 = straight into it.'],
 ['Timing','crouchTime','crouch time',0,900,10,70,'ms','Leader crouch before stepping off.'],
 ['Timing','yellFlashTime','! flash time',80,2200,20,640,'ms','How long each ! flash lasts.'],
 ['Timing','pileSettleTime','pile settle',0,3200,20,280,'ms','How long the pileup jumbles and settles before the hook comes.'],
 ['Timing','hookLowerTime','hook lower time',40,1400,10,220,'ms','Hook lowering behind the pileup.'],
 ['Timing','hookGripTime','hook grip time',40,1400,10,200,'ms','Hook squishing the pile into its scoop.'],
 ['Timing','stragglerHold','straggler hold',0,2600,20,520,'ms','Cowering pause before the hook returns for stragglers.'],
 ['Timing','yankBackTime','yank-back time',250,3800,10,720,'ms','Hook yank-back sweep across the new title.'],
 ['Timing','settleTime','settle time',40,1700,10,360,'ms','New title settling back to the word.'],
 ['Timing','slumpHold','slump hold',0,1400,10,260,'ms','Slump and tremble hold after the furnace glow.'],
 ['Physics','gravity','gravity',700,2600,50,1600,'px/s2','Gravity for jumps, drops and pileup hops. Jump heights stay put; gravity changes how snappy the fall is.'],
 ['Physics','restitution','bounciness',0,.6,.01,.22,'','Restitution of letter-letter collisions.'],
 ['Physics','friction','friction',0,1,.01,.25,'','Tangential friction in collisions: how much letters grip vs slide past each other.'],
 ['Physics','massVariance','mass variance',0,.6,.05,.35,'','Per-letter mass spread (plus/minus this fraction). Heavy letters shove light ones.'],
 ['Physics','collisionStiffness','collision stiffness',.15,1,.05,1,'x','De-penetration strength per solver pass. Low = soft, squishy overlaps.'],
 ['Physics','spinFactor','spin / torque',0,1.6,.05,1,'x','How much collisions spin letters.'],
 ['Physics','squashSpring','squash spring',60,520,10,230,'','Spring stiffness pulling squash/stretch back to shape.'],
 ['Physics','squashDamping','squash damping',2,42,1,17,'','Damping on the squash spring. Low = jelly wobble.'],
 ['Physics','gaitBounce','gait bounce',0,2.5,.05,1,'x','Height of the walking bounce.'],
 ['Physics','gaitFreq','gait frequency',.35,2.2,.05,1,'x','Walking bounce/tilt frequency.'],
 ['Physics','tremble','tremble',0,1.2,.05,.35,'x','Tremble amplitude after jumps, hits and yells. Kept small and brief; whimsy barely raises it.'],
 ['Physics','trembleDecay','tremble decay',.6,9,.1,5.5,'/s','How fast trembling dies away.'],
 ['Physics','airDrag','air drag',0,1.5,.05,.15,'/s','Horizontal drag while airborne.'],
 ['Physics','groundBounce','ground bounce',0,.5,.01,.24,'','Bounce factor when a falling letter hits the floor hard.'],
 ['Physics','maxRotation','max rotation',8,55,1,42,'deg','Hard ceiling on letter tilt so glyphs stay readable in the pile.'],
 ['Physics','maxVelocity','max velocity',160,520,10,400,'px/s','Hard speed ceiling for free letters (hook-gripped letters may travel at hook speed). Stops launches and tunnelling.'],
 ['Physics','impactAnticipation','impact anticipation',0,1,0.02,0,'','Followers flinch and squash just before hitting the pile. 0 = off.'],
 ['Physics','letterClumpiness','letter clumpiness',0,1,0.02,0,'','Nearby letters attract each other into a clump. 0 = off.'],
 ['Physics','recoveryWobble','recovery wobble',0,1,0.02,0,'','Extra wobble after landings and impacts. 0 = off.'],
 ['Physics','collisionPersonality','collision personality',0,1,0.02,0,'','Per-letter bounciness and friction personalities. 0 = all identical.'],
 ['Physics','pileCollapseChance','pile collapse chance',0,1,0.02,0,'','Chance the settled pile collapses outward before the hook. 0 = never.'],
 ['Physics','letterAftershock','letter aftershock',0,1,0.02,0,'','Chance of a delayed secondary flinch after a hard impact. 0 = off.'],
 ['Physics','impactChainGain','impact chain',0,1,0.02,0,'','Impacts propagate tremble to neighbouring letters. 0 = off.'],
 ['Physics','groundFriction','ground friction',0,22,0.5,7,'/s','How fast grounded letters skid to a stop.'],
 ['Physics','hopOverGain','hop-over height',0,2.2,0.05,1,'x','Follower hop height over letters standing in the way.'],
 ['Physics','landingSquashGain','landing squash',0,2.6,0.05,1,'x','Squash impulse on landing.'],
 ['Physics','hardHitThreshold','hard hit threshold',30,440,5,145,'px/s','Impact speed counted as a hard hit that can bounce a letter up.'],
 ['Physics','hardHitChance','hard hit bounce chance',0,1,0.02,0.3,'','Chance a hard hit bounces one letter up.'],
 ['Physics','hardHitJumpGain','hard hit jump',0,2.6,0.05,1,'x','Jump height from a hard hit.'],
 ['Physics','impactFxGain','impact effects',0,2.6,0.05,1,'x','Tremble and squash from impacts.'],
 ['Physics','dustGain','dust amount',0,3,0.1,1,'x','Dust puffs from impacts and landings. 0 = no dust.'],
 ['Physics','bracedMass','braced mass',0.02,1,0.02,0.16,'x','Inverse mass of the braced leader: low = immovable wall.'],
 ['Physics','standingMass','standing mass',0.15,2.2,0.05,0.8,'x','Inverse mass of standing letters relative to moving ones.'],
 ['Physics','pileupWallMargin','pileup wall margin',0,70,2,10,'px','How close to the exit edge the pileup wall sits.'],
 ['Hook','hookSpeed','hook speed',110,560,10,430,'px/s','How fast the hook slides in past the pileup.'],
 ['Hook','hookPullBoost','pull boost',1,2.2,.05,1.5,'x','Pull-back speed relative to entry: slightly faster by default.'],
 ['Hook','slipChance','slip chance',0,.65,.01,.14,'','Chance each letter slips the hook grip per yank, forcing another pass. At least one letter is always gripped per yank, and the last yank grips everyone.'],
 ['Hook','maxYanks','max yanks',1,4,1,3,'','Hook passes before the grip is guaranteed (2nd/3rd yank for stragglers). Slip chance only applies when this is 2 or more.'],
 ['Hook','hookSpring','hook spring',40,420,5,240,'','Capture-spring strength holding gripped letters in the scoop.'],
 ['Hook','captureRadius','capture radius',.7,1.4,.05,1,'x','Size of the hook stroke collision body.'],
 ['Hook','hookImpulse','hook impulse cap',60,380,10,290,'px/s','Max velocity the hook stroke can impart on contact (entry/yank-back use a fraction of it). Low = never wipes letters out.'],
 ['Hook','hookTelegraph','hook telegraph',0,1600,50,0,'ms','Hook peeks in overhead and looms before entering. 0 = no warning.'],
 ['Hook','hookResistance','hook resistance',0,1,0.02,0,'','Gripped letters dig in against the pull. 0 = no resistance.'],
 ['Hook','hookOvershoot','hook overshoot',0,140,5,0,'px','Hook slides this far past the pile, then backs up before lowering. 0 = stops on target.'],
 ['Hook','hookMissChance','hook miss chance',0,1,0.02,0,'','Chance the first yank misses the pile entirely and has to come back. 0 = never.'],
 ['Hook','releaseKick','release kick',0,1,0.02,0,'','Kick given to letters left on stage as the hook releases. 0 = off.'],
 ['Hook','letterCling','letter cling',0,1,0.02,0,'','Slipped letters cling toward the gripped group during the pull. 0 = off.'],
 ['Hook','hookTension','hook tension',0,1,0.02,0,'','Capture spring tension: letters stretch toward the scoop. 0 = as before.'],
 ['Hook','hookCatchAttemptChance','hook catch attempt',0,1,0.01,0.65,'','Chance the hook lunges to catch a letter that jump-dodged its pull.'],
 ['Hook','hookCatchSuccessChance','hook catch success',0,1,0.01,0.55,'','Chance a hook catch lunge re-grips the dodging letter.'],
 ['Hook','gripSquish','grip squish',0.35,1,0.01,0.85,'x','Letter squash when gripped in the scoop.'],
 ['Hook','pullRampTime','pull ramp time',0,1700,20,380,'ms','Time for the pull to reach full speed.'],
 ['Hook','slippedCapSpeed','slipped cap speed',0,450,10,150,'px/s','Max exit-ward speed of slipped letters during the pull.'],
 ['Hook','yankBackHeight','yank-back height',0,110,2,30,'px','Hook height above the platform on the yank-back.'],
 ['Hook','yankBackJumpGain','yank-back jump',0,2.6,0.05,1,'x','Jump height when the yank-back grazes a letter.'],
 ['Hook','dragTrembleChance','drag tremble chance',0,0.15,0.01,0.03,'/frame','Chance per 16ms frame a dragged letter trembles (scaled by frame interval, so the rate is frame-rate independent). 0 = never.'],
 ['Hook','scoopSpeedGain','scoop speed gain',1,2.2,0.01,1.15,'x','Speed ceiling for gripped letters relative to hook pull speed.'],
 ['Hook','stragglerJumpGain','straggler jump',0,2.6,0.05,1,'x','Straggler cowering jump height.'],
 ['Furnace','furnaceBrightness','brightness',0,1.2,.05,.45,'','Incinerator glow brightness. Faint by default; 0 = no glow (letters still react to the heat).'],
 ['Furnace','furnaceDistance','distance',.12,1,.01,.45,'x stage','How far the glow reaches in from offscreen, as a fraction of stage width.'],
 ['Furnace','furnaceHue','hue',0,70,1,28,'deg','Glow hue: 0 red, 28 orange, 55 amber.'],
 ['Furnace','furnaceDelay','delay',0,1600,50,250,'ms','Pause after the yank-back before the furnace glow.'],
 ['Furnace','furnaceDuration','duration',500,2600,50,1500,'ms','How long the glow burns.'],
 ['Furnace','furnacePulse','furnace pulse',0,1,0.02,0,'','Glow throbs in pulses while burning. 0 = steady burn.'],
 ['Furnace','furnaceHeatHaze','heat haze',0,1,0.02,0,'','Letters wobble in the heat during the glow. 0 = off.'],
 ['Furnace','reactChance','react chance',0,1,0.02,0.68,'','Chance a non-trembling letter jumps at the glow.'],
 ['Furnace','reactJumpGain','react jump',0,2.6,0.05,1,'x','Jump height reacting to the furnace glow.'],
 ['Furnace','slumpGain','slump amount',0,2.6,0.05,1,'x','How deep tremblers slump in the glow.'],
 ['Furnace','flareChance','flare chance',0,1,0.01,0.45,'','Chance a letter jumps at the flare.'],
 ['Visibility','showPlatform','platform',null,null,null,1,'','Show the platform plank.'],
 ['Visibility','showTpusher','T pusher',null,null,null,1,'','Show the sideways T pusher (shaft extends offscreen).'],
 ['Visibility','showHook','hook',null,null,null,1,'','Show the hook (shaft extends offscreen). Physics still applies.'],
 ['Slapstick mechanics','leaderEgo','leader ego',0,100,5,35,'','Leader poses and preens before yelling. 0 = all business.'],
 ['Slapstick mechanics','yellEchoCount','yell echoes',0,5,1,2,'','Echo !s trailing each yell.'],
 ['Slapstick mechanics','yellBackfire','yell backfire',0,100,5,20,'','Chance the leader is blown back by its own yell.'],
 ['Slapstick mechanics','leaderLookBack','leader look-back',0,100,5,30,'','Leader keeps looking back while bumbling to its stop.'],
 ['Slapstick mechanics','dominoGossip','domino gossip',0,100,5,55,'','A ripple of hops and trembles spreads through the settled pile.'],
 ['Slapstick mechanics','letterUnderstudy','letter understudy',0,100,5,35,'','One follower understudies the leader, mirroring its yells.'],
 ['Slapstick mechanics','badStackingDecisions','bad stacking decisions',0,100,5,30,'','Pile letters try to climb and stack on each other.'],
 ['Slapstick mechanics','playingDead','playing dead',0,100,5,20,'','Some letters go limp and play dead in the hook scoop.'],
 ['Slapstick mechanics','alphabetEntanglement','alphabet entanglement',0,100,5,25,'','Neighbouring letters stick together in the pile and drag.'],
 ['Slapstick mechanics','pilePeekaboo','pile peekaboo',0,100,5,25,'','Letters pop up out of the pile for a look around.'],
 ['Slapstick mechanics','hookFishing','hook fishing',0,100,5,40,'','Hook dangles and bobs over the pile before gripping.'],
 ['Slapstick mechanics','hookSnagging','hook snagging',0,100,5,45,'','Hook snags on a letter sliding in and has to shake free.'],
 ['Slapstick mechanics','hookSecondThoughts','hook second thoughts',0,100,5,30,'','Hook starts the pull, hesitates, backs up, then commits.'],
 ['Slapstick mechanics','hookLeaveBehind','hook leave-behind',0,100,5,35,'','Hook deliberately leaves one letter behind on the first yank.'],
 ['Slapstick mechanics','pusherStamp','pusher stamp',0,100,5,50,'','T pusher stamps down on the title on arrival.'],
 ['Slapstick mechanics','pusherDoubleTap','pusher double-tap',0,100,5,25,'','T pusher backs off and taps the title again.'],
 ['Slapstick mechanics','pusherMisalignment','pusher misalignment',0,100,5,15,'','Next title arrives crooked and misaligned.'],
 ['Slapstick mechanics','furnaceAppetite','furnace appetite',0,100,5,60,'','Glow reaches hungrily in and letters lean toward it.'],
 ['Slapstick mechanics','furnaceBurp','furnace burp',0,100,5,35,'','Furnace burps mid-glow: flare, dust and a flinch.'],
 ['Slapstick mechanics','letterWitnessProtection','witness protection',0,100,5,10,'','One new letter hides during the yank-back and glow.'],
 ['Slapstick mechanics','alphabetSolidarity','alphabet solidarity',0,100,5,10,'','Leader waits for stragglers; left-behind letters huddle.'],
 ['Slapstick mechanics','furnaceRejectsOne','furnace rejects one',0,100,5,5,'','Furnace spits one new letter back out of the glow.'],
 ['Advanced','bodyWidthFactor','body width factor',0.22,0.52,0.01,0.44,'x','Letter collision body width relative to glyph width.'],
 ['Advanced','bodyHeightFactor','body height factor',0.22,0.52,0.01,0.46,'x','Letter collision body height relative to glyph height.'],
];
const PARAMS={};
for(const d of DEFS)PARAMS[d[1]]=d[6];
/* --- ultra + action checklist + super parameters + override ----------
   Presets first, then four modules above the 166 sub-parameters:
   0. ULTRA: one parameter that does everything, from nothing to the
      insanely broken maxed everything, on a 0..100 scale. 0 = every
      expressive sub-parameter at its minimum and every action off;
      25 = Barely Alive; 65 = the default (reasonable, slightly
      excessive, physically consistent); 100 = every expressive
      maximum and every action on. Between, it sets all ten supers
      from a designed curve (tempo/violence/weight/squish rise
      together so faster hits land on heavier, softer bodies; chaos
      lags so the middle stays physically consistent) and enables
      checklist actions by threshold; at the two ends (below ~14,
      above ~91) it blends toward the literal minima / maxima —
      expressive parameters only, never clock/solver/timing/speed/
      font (blending those was the ultra regression: glacial at the
      bottom, sequences never finishing at the top). The display
      scale maps to the curve's 0..100 intensity via ultraEffective()
      (25 -> 18, Barely Alive's curve intensity; 65 -> ~62, the
      default; 100 -> 100), preserving the calibration that had
      Barely Alive at basically 100 on the old 0..400 scale, divided
      by four.
      Editing a super, action, override or manual sub-parameter
      releases ultra (custom); editing ultra resets manual tweaks +
      override first, then applies the curve. Applying a preset
      sets ultra AND its nested supers/checklist/sub-parameters and
      keeps ultra at the preset's value; moving the ultra slider
      afterwards re-derives everything from the curve.
   1. ACTIONS: every distinct thing the letters (and hook/pusher) can
      do, as a checklist. Off forces its governing parameters to their
      off values (and gates the choreography site where a parameter
      alone cannot); on writes enable values for parameters that are
      otherwise off. Core actions fall back to a plain version so the
      sequence always completes with everything unticked.
   2. SUPERS: whimsy + nine other super parameters. Between them they
      control every sub-parameter: each sub-parameter has a primary
      super (direction + strength by relationship) plus secondary
      relationships (chances also follow chaos, holds also follow
      tempo inversely, hook parameters also follow hook menace...).
      Neutral supers (whimsy 0, the rest 50) reproduce every default
      exactly. Whimsy (and hook menace / dread / chaos at high values)
      also enables checklist actions as it crosses their thresholds.
   3. OVERRIDE: one slider that overrides every parameter with its
      position between its lowest and highest value. Editing any
      super parameter (or preset / action / manual sub-parameter)
      first resets the override — parameters return to the super
      results — and only then applies the edit. Super edits also
      clear manual sub-parameter tweaks for the same reason.
   Presets (21): every one has an ultra value (0..100) and nested
   supers + checklist + pacing/hook sub-parameters; either way every
   sub-parameter is defined. Hook Horror is exaggerated, Hyper Hook
   Horror goes further, and a lesser dose of hook horror (telegraph,
   tension, resistance, cling, release kick) is folded into
   Unhinged, Physics Apocalypse, Precision Machine and
   Slow-Motion Disaster. */
const SUPER_DEFS=[
 ['whimsy','whimsy',0,'Theatre: false starts, double-takes, dominoes, pop-outs, backwards letters, struggle, furnace flare, escape attempts — and every slapstick mechanic. Crossing 20/40/60/80/100 enables those actions in the checklist; in between it continuously scales mechanics, yells, peers, gait and tremble.'],
 ['tempo','tempo',50,'Speed of the whole show: sequence speed, walk/run/hook speeds and accelerations up; yell gaps, holds, push-in and settle times down.'],
 ['violence','violence',50,'Impact: bounciness, spin, pileup force, hook impulse, hard-hit bounces, jump heights.'],
 ['weight','weight',50,'Gravity and heft: gravity, friction, mass, drop velocity, air drag.'],
 ['squish','squish',50,'Elasticity: incoming squish, crouch, lean and bunching up; collision stiffness and squash springs down (softer bodies).'],
 ['chaos','chaos',50,'Randomness: every chance, variance, personality, slip/miss/overshoot and misalignment.'],
 ['scale','scale',50,'Size of the world: stage height, font size, letter spacing, platform, row, yell size, hook geometry distances.'],
 ['hook','hook menace',50,'The hook: pull boost, spring, capture, catch chances, telegraph and tension up; slip and miss chances down. Fast entry, pull and retract.'],
 ['dread','furnace dread',50,'The furnace: brightness, reach, darkness, glow, reaction and slump, heat haze and pulse.'],
 ['production','production',50,'Production value: titles (short to long), dot style, colours, visible props and dust. Low production hides props and strips the staging back.'],
];
const SUPER_STATE={};for(const s of SUPER_DEFS)SUPER_STATE[s[0]]=s[2];
function superT(k){return k==='whimsy'?SUPER_STATE.whimsy/100:(SUPER_STATE[k]-50)/50;}
/* action: key, label, phase, defaultOn, whimsyEnableAt (null = not
   whimsy-managed), offValues, enableValues, description,
   optional [superKey,threshold] also enabling it */
const ACTIONS=[
 ['approach-edge','walk to platform edge','Leader',1,null,{},{},'Leader walks to the end of the platform. Off: starts there.'],
 ['peer-down','peer down at the drop','Leader',1,null,{peerChance:0},{peerChance:.45},'Letters peer over the edge before stepping off.'],
 ['false-start','false start','Leader',0,20,{},{falseStartGain:1},'Whimsy 20: leader backs up, shakes its head, re-approaches.'],
 ['head-shake','head-shake “nope”','Leader',0,20,{},{},'Whimsy 20: the nope / fine head-shake during the false start.'],
 ['crouch','crouch before stepping off','Leader',1,null,{crouchTime:0},{crouchTime:70},'Anticipation crouch at the edge.'],
 ['step-off-drop','step off / drop','Leader',1,null,{platformHeight:0},{platformHeight:7},'The barely-any-height drop off the platform. Off: flat floor.'],
 ['bumble-walk','bumble gait','Leader',1,null,{gaitBounce:0},{gaitBounce:1},'Bouncing alternating-tilt walk. Off: smooth glide.'],
 ['look-back','leader look-back','Leader',1,null,{leaderLookBack:0},{leaderLookBack:30},'Leader glances back while bumbling.'],
 ['mirror-turn','mirror turn to yell','Leader',1,null,{},{},'Leader mirrors around to face the others.'],
 ['leader-ego','leader ego pose','Leader',1,null,{leaderEgo:0},{leaderEgo:35},'Pose and preen before yelling.'],
 ['double-take','double-take','Leader',0,40,{},{},'Whimsy 40: double-take before turning back.'],
 ['yell','yell (!)','Yell & waves',1,null,{yellCount:1,yellLeanGain:0,yellStretchGain:0},{yellCount:3},'Lean back, lean in, plain ! flashes. Off: waves launch silently.'],
 ['yell-echoes','yell echoes','Yell & waves',1,null,{yellEchoCount:0},{yellEchoCount:2},'Smaller echo !s trail the yell.'],
 ['yell-backfire','yell backfire','Yell & waves',1,null,{yellBackfire:0},{yellBackfire:20},'The yell blows the leader backwards.'],
 ['understudy','understudy mirrors yell','Yell & waves',1,null,{letterUnderstudy:0},{letterUnderstudy:35},'One follower mirrors the leader’s yell.'],
 ['startle-jump','startle jump at yell','Yell & waves',1,null,{yellJumpGain:0},{yellJumpGain:1},'The others jump in time with each yell.'],
 ['tremble','tremble','Yell & waves',1,null,{tremble:0},{tremble:.35},'All trembling, everywhere.'],
 ['stubborn-dawdle','stubborn dawdle','Yell & waves',0,50,{letterStubbornness:0},{letterStubbornness:.6},'Followers dawdle before obeying the yell.'],
 ['wave-run','wave run to pileup','Yell & waves',1,null,{followerGain:.55,followerRunSpeed:80},{followerGain:1},'Random waves run for the exit end. Off: they stroll.'],
 ['hop-over','hop over standing letters','Yell & waves',1,null,{hopOverGain:0},{hopOverGain:1},'Followers hop letters still standing in the way.'],
 ['edge-avoidance','shy from the edge','Yell & waves',0,30,{edgeAvoidance:0},{edgeAvoidance:.6},'Letters shy away from the exit edge.'],
 ['pileup-collide','traffic pileup','Pileup',1,null,{pileupGain:.1},{pileupGain:1.35},'Followers accelerate into the jam behind the leader.'],
 ['domino-ripple','domino ripple hop','Pileup',0,40,{},{},'Whimsy 40: ripple hop through the jumble.'],
 ['domino-gossip','domino gossip','Pileup',1,null,{dominoGossip:0},{dominoGossip:55},'A gossip ripple jumps through the settled pile.'],
 ['pop-out','pileup pop-out','Pileup',0,60,{},{},'Whimsy 60: one letter pops out of the pile, lands back in.'],
 ['peekaboo','pile peekaboo','Pileup',1,null,{pilePeekaboo:0},{pilePeekaboo:25},'Letters pop up for a look.'],
 ['bad-stacking','bad stacking decisions','Pileup',1,null,{badStackingDecisions:0},{badStackingDecisions:30},'Letters try to climb the pile.'],
 ['pile-collapse','pile collapse','Pileup',0,70,{pileCollapseChance:0},{pileCollapseChance:.5},'The whole pile collapses outward.'],
 ['playing-dead','playing dead','Pileup',1,null,{playingDead:0},{playingDead:20},'Letters go limp in the scoop.'],
 ['entanglement','alphabet entanglement','Pileup',1,null,{alphabetEntanglement:0},{alphabetEntanglement:25},'Neighbours stay entangled at fixed spacing.'],
 ['clumpiness','letter clumpiness','Pileup',0,35,{letterClumpiness:0},{letterClumpiness:.6},'Letters drift toward each other.'],
 ['solidarity','alphabet solidarity','Pileup',1,null,{alphabetSolidarity:0},{alphabetSolidarity:10},'Leader waits for stragglers; stragglers huddle.'],
 ['impact-anticipation','impact anticipation brace','Pileup',0,25,{impactAnticipation:0},{impactAnticipation:.6},'Letters brace and tremble before impact.'],
 ['aftershock','letter aftershock','Pileup',0,60,{letterAftershock:0},{letterAftershock:.5},'Delayed tremble/jump after a hard hit.'],
 ['recovery-wobble','recovery wobble','Pileup',0,45,{recoveryWobble:0},{recoveryWobble:.6},'Wobble while recovering from landings and hits.'],
 ['collision-personality','collision personality','Pileup',0,35,{collisionPersonality:0},{collisionPersonality:.6},'Per-letter bounciness and friction personalities.'],
 ['impact-chain','impact chain tremble','Pileup',0,50,{impactChainGain:0},{impactChainGain:.6},'Impacts tremble nearby letters too.'],
 ['incoming-push','T-pusher shove (heels dug)','Incoming',1,null,{showTpusher:0,incomingSquish:1,incomingLean:0,incomingBunch:0},{showTpusher:1,incomingSquish:.72},'Next title shoved in squished, heels dug. Off: it slides in plainly.'],
 ['staggered-entrance','staggered entrance','Incoming',0,45,{staggeredEntrance:0},{staggeredEntrance:.7},'Incoming letters arrive one after another.'],
 ['pusher-stamp','pusher stamp','Incoming',1,null,{pusherStamp:0},{pusherStamp:50},'The T stamps down on the arriving title.'],
 ['pusher-double-tap','pusher double-tap','Incoming',1,null,{pusherDoubleTap:0},{pusherDoubleTap:25},'The T backs off and taps the title again.'],
 ['pusher-recoil','pusher recoil bounce','Incoming',0,55,{pusherRecoil:0},{pusherRecoil:.6},'Title bounces back against the T, then settles.'],
 ['pusher-impact','pusher arrival thump','Incoming',0,40,{pusherImpact:0},{pusherImpact:.6},'Arrival thump: squash, tremble, dust, small jumps.'],
 ['backwards-letter','backwards incoming letter','Incoming',0,60,{},{},'Whimsy 60: one incoming letter arrives backwards and flips itself.'],
 ['heel-dig-shuffle','heel-dig shuffle','Incoming',0,80,{},{},'Whimsy 80: incoming letters shuffle as they settle.'],
 ['witness-protection','witness protection hide','Incoming',1,null,{letterWitnessProtection:0},{letterWitnessProtection:10},'One new letter hides during the yank-back.'],
 ['hook-telegraph','hook telegraph loom','Hook',0,65,{hookTelegraph:0},{hookTelegraph:700},'Hook looms overhead before entering.',['hook',70]],
 ['hook-swoop','fast hook swoop + retract','Hook',1,null,{hookSpeed:170,hookPullBoost:1,yankBackTime:2600},{hookSpeed:430},'Hook comes out, pulls and retracts much faster, proportionally. Off: slow hook.'],
 ['hook-fishing','hook fishing bob','Hook',1,null,{hookFishing:0},{hookFishing:40},'Hook dangles and bobs before gripping.'],
 ['hook-snagging','hook snagging','Hook',1,null,{hookSnagging:0},{hookSnagging:45},'Hook snags on a letter and shakes free.'],
 ['hook-grip','hook grip + drag','Hook',1,null,{showHook:0},{showHook:1},'The visible hook wraps the jumble and drags it off. Off: invisible drag.'],
 ['struggle','struggle in the scoop','Hook',0,80,{},{struggleChance:.6},'Whimsy 80: gripped letters struggle and jump.'],
 ['hook-second-thoughts','hook second thoughts','Hook',1,null,{hookSecondThoughts:0},{hookSecondThoughts:30},'Hook hesitates and backs up before pulling.'],
 ['jump-dodge','jump-dodge the hook pull','Hook',1,null,{jumpDodgeAttemptChance:0},{jumpDodgeAttemptChance:.35,jumpDodgeSuccessChance:.45},'Gripped letters jump to dodge the pull (attempt + success chances). Not on the final yank.'],
 ['run-away','run away from the hook','Hook',1,null,{},{runAwaySpeed:195},'Slipped/dodged letters run for the entry side (delay, speed, acceleration).'],
 ['hook-catch','hook catch lunge','Hook',1,null,{hookCatchAttemptChance:0},{hookCatchAttemptChance:.65,hookCatchSuccessChance:.55},'Hook lunges to catch a dodging letter (attempt + success chances).'],
 ['slip-escape','slip the grip','Hook',1,null,{slipChance:0},{slipChance:.14},'Letters slip the grip and force another yank.'],
 ['escape-attempt','mid-drag escape attempt','Hook',0,100,{},{escapeChance:1},'Whimsy 100: one letter tries to escape mid-drag.'],
 ['hook-leave-behind','hook leave-behind','Hook',1,null,{hookLeaveBehind:0},{hookLeaveBehind:35},'Hook deliberately leaves one letter behind.'],
 ['hook-miss','hook miss','Hook',0,75,{hookMissChance:0},{hookMissChance:.45},'First yank misses everyone.',['chaos',75]],
 ['hook-overshoot','hook overshoot','Hook',0,70,{hookOvershoot:0},{hookOvershoot:70},'Hook overshoots past the group, backs up.',['chaos',70]],
 ['hook-resistance','hook resistance drag','Hook',0,60,{hookResistance:0},{hookResistance:.55},'Letters resist: slower, weaker pull, more tremble.',['hook',65]],
 ['letter-cling','cling to the scoop','Hook',0,55,{letterCling:0},{letterCling:.6},'Slipped letters cling toward the scoop.'],
 ['hook-tension','hook tension stretch','Hook',0,70,{hookTension:0},{hookTension:.55},'Gripped letters stretch under hook tension.',['hook',70]],
 ['release-kick','release kick','Hook',0,65,{releaseKick:0},{releaseKick:.6},'Letters kick as the hook releases them.'],
 ['straggler-cower','straggler cower + jump','Hook',1,null,{stragglerJumpChance:0,stragglerHold:0},{stragglerJumpChance:.5},'Left-behind letters cower and jump while the hook returns.'],
 ['yank-back-graze','yank-back graze','Hook',1,null,{yankBackJumpGain:0},{yankBackJumpGain:1},'Hook yanks back overhead; contacted letters jump. Off: no yank-back.'],
 ['mock-return','return to mock the hook','Hook',1,null,{mockReturnChance:0},{mockReturnChance:.5},'A cleared letter returns from off the entry side, mocks the hook, leaves again.'],
 ['furnace-appetite','furnace appetite lean','Furnace & settle',1,null,{furnaceAppetite:0},{furnaceAppetite:60},'Glow reaches in; letters lean toward it.'],
 ['furnace-react','furnace glow jump','Furnace & settle',1,null,{reactChance:0},{reactChance:.68},'Non-tremblers jump from the furnace light.'],
 ['furnace-slump','furnace slump','Furnace & settle',1,null,{slumpGain:0},{slumpGain:1},'Tremblers slump in the glow.'],
 ['furnace-flare','furnace dip-and-flare','Furnace & settle',0,100,{},{flareChance:.45},'Whimsy 100: glow dips, then flares and catches more letters.'],
 ['furnace-burp','furnace burp','Furnace & settle',1,null,{furnaceBurp:0},{furnaceBurp:35},'Furnace burps: flare plus flinch.'],
 ['furnace-rejects','furnace rejects one','Furnace & settle',1,null,{furnaceRejectsOne:0},{furnaceRejectsOne:5},'One letter is spat back out of the glow.'],
 ['heat-haze','heat-haze wobble','Furnace & settle',0,80,{furnaceHeatHaze:0},{furnaceHeatHaze:.7},'Letters wobble in the furnace heat.',['dread',75]],
 ['furnace-pulse','furnace pulse','Furnace & settle',0,75,{furnacePulse:0},{furnacePulse:.7},'Glow pulses while it burns.',['dread',70]],
 ['stand-straight','stand straight / settle','Furnace & settle',1,null,{settleTime:40},{settleTime:360},'Letters recover and settle back into the word.'],
 ['dust-kick','dust kicks','Body',1,null,{dustGain:0},{dustGain:1},'Dust puffs on landings and impacts.'],
 ['squash-stretch','squash & stretch','Body',1,null,{landingSquashGain:0,impactFxGain:0},{landingSquashGain:1,impactFxGain:1},'Impact and landing squash.'],
 ['spin-tumble','spin / tumble','Body',1,null,{spinFactor:0},{spinFactor:1},'Collisions spin letters.'],
 ['hard-hit-bounce','hard-hit bounce up','Body',1,null,{hardHitChance:0},{hardHitChance:.3},'Hard hits bounce one letter upward.'],
 ['title-hold','title hold pose','Body',0,35,{titleHoldTime:0},{titleHoldTime:200},'Letters hold the title pose before the sequence starts.'],
];
const ACT={};for(const a of ACTIONS)ACT[a[0]]=!!a[3];
function act(k){return ACT[k]!==false;}
const MANUAL={}; /* manual sub-parameter tweaks, above supers+actions */
const AUTO_FLOORS=new Set(); /* MANUAL keys written by action enabling */
let OVERRIDE=null; /* null = off; 0..100 = every param at that min->max % */
const ULTRA_MAX=100;
const ULTRA_DEFAULT=65; /* reasonable, slightly excessive, consistent */
let ULTRA=ULTRA_DEFAULT; /* null = released (custom, below-ultra edit) */
let ACTIVE_PRESET=null; /* preset whose nested profile is applied */
/* Display ultra (0..100) -> curve intensity (0..100). Anchored at
   Barely Alive: display 25 = intensity 18, display 65 = intensity
   ~62 (the default), display 100 = intensity 100 (insanely broken),
   display 0 = 0. This is the old 0..400 calibration divided by
   four (Barely Alive was basically 100 there), so every ultra
   preset keeps exactly its previous intensity. */
function ultraEffective(u){
  u=clamp(u,0,ULTRA_MAX);
  return u<=25?u*18/25:18+(u-25)*82/75;
}
let lastIncoming=null; /* auto push-in timing of the latest sequence */
let showHitboxes=false;
/* Relationship routing: which super primarily drives each
   sub-parameter, and in which direction. Explicit overrides first —
   the generic rules below misrouted several (hook speed followed
   tempo, T-pusher speed and pusher impact followed whimsy, impact
   effects followed production, landing squash was inverted, the
   hook telegraph lengthened with menace, dodge chances followed
   chaos instead of menace). Presets are only as coherent as this
   table. */
const REL={
  speed:['tempo',1],speedup:['tempo',1],tPusherSpeed:['tempo',1],
  hookSpeed:['hook',1],hookPullBoost:['hook',1],hookSpring:['hook',1],
  captureRadius:['hook',1],hookImpulse:['hook',1],hookTelegraph:['hook',-1],
  slipChance:['hook',-1],hookMissChance:['hook',-1],maxYanks:['hook',1],
  hookCatchAttemptChance:['hook',1],hookCatchSuccessChance:['hook',1],
  jumpDodgeAttemptChance:['hook',-1],jumpDodgeSuccessChance:['hook',-1],
  runAwaySpeed:['tempo',1],runAwayAccel:['tempo',1],runAwayDelay:['tempo',-1],
  mockReturnChance:['whimsy',1],mockDuration:['tempo',-1],
  pusherImpact:['violence',1],pusherRecoil:['squish',1],
  staggeredEntrance:['whimsy',1],impactFxGain:['violence',1],
  landingSquashGain:['squish',1],squashSpring:['squish',-1],
  squashDamping:['squish',-1],incomingSquish:['squish',-1],
  gripSquish:['squish',-1],tremble:['whimsy',1],trembleDecay:['whimsy',1],
  gaitBounce:['whimsy',1],gaitFreq:['whimsy',1],
  yellCount:['whimsy',1],yellGap:['tempo',-1],yellSize:['scale',1],
  yellSaturation:['production',1],yellLeanGain:['whimsy',1],
  yellStretchGain:['whimsy',1],yellJumpGain:['whimsy',1],
  peerChance:['whimsy',1],stopMargin:['scale',1],
  incomingDelay:['tempo',-1],incomingDuration:['tempo',-1],
  incomingLean:['squish',1],incomingBunch:['squish',1],
  incomingBounce:['squish',1],letterStubbornness:['chaos',1],
  edgeAvoidance:['chaos',1],titleExitEase:['chaos',1],
  whimsySlowdown:['whimsy',1],whimsyBeatGain:['whimsy',1],
  whimsyJumpGain:['whimsy',1],falseStartGain:['whimsy',1],
  struggleChance:['whimsy',1],stragglerJumpChance:['whimsy',1],
  escapeChance:['whimsy',1],yankBackJumpGain:['violence',1],
  hookResistance:['chaos',1],letterCling:['chaos',1],
  hookOvershoot:['chaos',1],releaseKick:['chaos',1],hookTension:['hook',1],
};
function primaryFor(d){
  const g=d[0],k=d[1],lk=k.toLowerCase();
  if(REL[k])return REL[k];
  const has=(...ws)=>ws.some(w=>lk.includes(w));
  if(k==='whimsy')return['whimsy',1];
  if(g==='Content'){if(k==='fontSize'||k==='letterSpacing')return['scale',1];return['production',1];}
  if(g==='Stage'){if(k.includes('Color'))return['production',1];return['scale',1];}
  if(g==='Visibility')return['production',1];
  if(g==='Furnace'){if(k==='furnaceDelay')return['tempo',-1];
    return['dread',1];}
  if(g==='Slapstick mechanics')return['whimsy',1];
  if(g==='Timing'){
    if(k==='yankBackTime')return['hook',-1];return['tempo',-1];}
  if(g==='Hook'){
    if(has('chance','resistance','cling','overshoot'))return['chaos',1];
    if(has('height','reach','distance','spacing','margin'))return['scale',1];
    if(has('impulse','push'))return['violence',1];
    return['hook',1];
  }
  if(g==='Physics'){
    if(has('chance','personality','variance','clump','aftershock','anticipation','recovery','chain','collapse'))return['chaos',1];
    if(has('gravity','friction','mass','braced','standing','airdrag'))return['weight',1];
    if(has('squash','stiffness'))return['squish',-1];
    if(has('tremble','gait'))return['whimsy',1];
    if(has('dust'))return['production',1];
    if(has('margin'))return['scale',1];
    return['violence',1];
  }
  if(g==='Advanced')return['scale',1];
  /* Choreography */
  if(has('peer','whimsy','falsestart','domino','struggle','escape','stragglerjump','staggered'))return['whimsy',1];
  if(has('chance','stubborn','misalign','avoidance','ease'))return['chaos',1];
  if(has('squish','lean','bunch','squash','bounce'))return['squish',1];
  if(has('size','margin'))return['scale',1];
  if(has('pileup','jump'))return['violence',1];
  if(has('delay','duration','gap','time'))return['tempo',-1];
  return['tempo',1];
}
/* How far a super may move a sub-parameter, as a fraction of its
   whole range at full super deflection. Deterministic and sized by
   relationship — the old hash-random 0.55..0.95 strengths meant any
   preset with whimsy/violence/chaos up shoved dozens of parameters
   toward their bounds at once (tremble, gait, yell count included),
   which is why every preset felt wrong in the same way. Layout
   moves visibly (a preset must change the stage), mechanics move
   moderately, tremble/gait/duration drivers barely move. */
const SENSITIVE={tremble:.12,trembleDecay:.25,gaitBounce:.26,gaitFreq:.3,
  yellCount:.16,speed:.34,whimsySlowdown:.22,whimsyBeatGain:.28,
  incomingDuration:.3,mockReturnChance:.34,pileupGain:.26,hopOverGain:.3,
  followerGain:.3,hookSpring:.3,maxVelocity:.26,titleHoldTime:.3,
  yellEchoCount:.34,maxYanks:.3,stageHeight:.52,letterSpacing:.4,
  platformHeight:.4,platformWidth:.44};
function strengthFor(d){
  if(SENSITIVE[d[1]]!==undefined)return SENSITIVE[d[1]];
  if(d[1].toLowerCase().includes('chance'))return .48;
  switch(d[0]){
    case 'Slapstick mechanics':return .46;
    case 'Stage':return .5;
    case 'Furnace':return .44;
    case 'Hook':return .4;
    case 'Choreography':return .4;
    case 'Physics':return .37;
    case 'Timing':return .32;
    case 'Advanced':return .3;
    default:return .42;
  }
}
function secondaryFor(d,primary){
  let s=0;const g=d[0],lk=d[1].toLowerCase();
  const add=(sup,w)=>{if(primary!==sup)s+=w*superT(sup);};
  if(g==='Slapstick mechanics')add('chaos',.16);
  if(lk.includes('chance')){add('chaos',.15);add('whimsy',.1);}
  if(g==='Timing'){add('tempo',-.12);if(lk.startsWith('hook'))add('hook',-.14);}
  if(g==='Hook')add('hook',.14);
  if(g==='Furnace')add('dread',.12);
  if(g==='Physics')add('violence',.1);
  if(lk.includes('tremble')||lk.includes('gait'))add('whimsy',.1);
  if(lk.includes('speed')||lk.includes('accel'))add('tempo',.1);
  if(lk.includes('height')||lk.includes('size')||lk.includes('margin')||lk.includes('distance'))add('scale',.08);
  return s;
}
function snapVal(d,v){
  const min=d[3],max=d[4],step=d[5]||1;
  v=clamp(min+Math.round((v-min)/step)*step,min,max);
  return Math.round(v*1e6)/1e6;
}
function hexToHsl(hex){
  const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0;const l=(mx+mn)/2;
  const dd=mx-mn,s=dd===0?0:dd/(1-Math.abs(2*l-1));
  if(dd){if(mx===r)h=((g-b)/dd)%6;else if(mx===g)h=(b-r)/dd+2;else h=(r-g)/dd+4;h*=60;if(h<0)h+=360;}
  return[h,s,l];
}
function hslToHex(h,s,l){
  h=((h%360)+360)%360;s=clamp(s,0,1);l=clamp(l,0,1);
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return'#'+rgb.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
}
/* value a sub-parameter takes from supers alone (before actions,
   manual tweaks and override). Neutral supers => exact default. */
function superValueFor(d){
  const k=d[1];
  if(k==='whimsy')return SUPER_STATE.whimsy;
  if(d[3]===null){ /* titles / dot style / colours / visibility */
    const t=superT('production'),w=superT('whimsy');
    if(k==='titles')return t<-.3?'ONE, TWO, THREE, FOUR'
      :t>.35?'DISAPPOINTMENT, INCONVENIENCE, BUREAUCRACY, REGRET':d[6];
    if(k==='dotStyle')return t<-.45?'none':t<-.15?'bars':t>.45?'numbers':'dots';
    if(k.indexOf('show')===0){
      const th=k==='showPlatform'?-.8:k==='showTpusher'?-.55:-.35;
      return t>=th?1:0;
    }
    if(t===0&&w===0)return d[6]; /* colour: exact default at neutral */
    const hsl=hexToHsl(d[6]);
    /* a tint, not a repaint: ink stays dark, stage stays light */
    const l=k==='stageColor'?clamp(hsl[2]+t*.05,.82,.97)
      :clamp(hsl[2]+t*.04,.04,.3);
    return hslToHex(hsl[0]+t*42+w*18,clamp(hsl[1]+Math.abs(t)*.3+w*.12,0,.8),l);
  }
  if(k==='fontSize'){ /* 0 = auto at neutral; explicit either side,
       gentle: presets change the type size, they do not blow it up */
    const t=superT('scale');
    return t===0?0:t<0?Math.round(20+t*5):Math.round(20+t*12);
  }
  const prim=primaryFor(d),dir=prim[1];
  const norm0=(d[6]-d[3])/(d[4]-d[3]);
  const p=clamp(norm0+dir*strengthFor(d)*superT(prim[0])+secondaryFor(d,prim[0]),0,1);
  return snapVal(d,d[3]+p*(d[4]-d[3]));
}
function overrideValueFor(d,at){
  const k=d[1],v=(at===undefined?OVERRIDE:at)/100;
  if(d[3]===null){
    if(k==='titles')return v<.33?'ONE, TWO, THREE, FOUR'
      :v<.66?d[6]:'DISAPPOINTMENT, INCONVENIENCE, BUREAUCRACY, REGRET';
    if(k==='dotStyle')return v<.25?'none':v<.5?'bars':v<.75?'dots':'numbers';
    if(k.indexOf('show')===0){
      const th=k==='showPlatform'?.3:k==='showTpusher'?.5:.7;
      return v>=th?1:0;
    }
    /* colours sweep lowest->highest; ink inverted vs stage so the
       title stays readable at both ends */
    const l=k==='stageColor'?v:1-v;
    return hslToHex(210,.25,l);
  }
  if(k==='fontSize')return Math.round(14+v*26);
  return snapVal(d,d[3]+v*(d[4]-d[3]));
}
let syncControlsUI=null; /* registered by buildParams */
let controlsReady=false;
function recomputeParams(){
  const prev={};for(const d of DEFS)prev[d[1]]=PARAMS[d[1]];
  for(const d of DEFS)PARAMS[d[1]]=superValueFor(d);
  for(const a of ACTIONS){ /* checklist off forces governing params */
    if(ACT[a[0]])continue;
    for(const k of Object.keys(a[5]))PARAMS[k]=a[5][k];
  }
  const ultraEff=ULTRA===null?null:ultraEffective(ULTRA);
  if(ultraEff!==null&&(ultraEff<10||ultraEff>90)){
    /* Ultra ends: blend to the literal minima (nothing) / maxima
       (insanely broken), exact at display 0 and 100 — but ONLY for expressive
       parameters. The clock/solver/timing parameters (Timing +
       Advanced groups, speed/speedup/whimsySlowdown, font size and
       letter spacing) never blend to their extremes: blending those
       was the ultra regression — low ultra went glacial (speed and
       every hold pinned at their worst), high ultra dilated physics
       time until sequences never finished and titles overflowed.
       Those parameters still move with the supers; they just stay
       inside the playable envelope at every ultra value. */
    const to=ultraEff<10?0:100,f=ultraEff<10?(10-ultraEff)/10:(ultraEff-90)/10;
    const neverBlend=d=>d[0]==='Timing'||d[0]==='Advanced'
      ||d[7]==='ms' /* every duration/delay/hold, wherever it lives */
      ||['speed','speedup','whimsySlowdown','whimsyBeatGain',
        'fontSize','letterSpacing','yellCount'].includes(d[1]);
    for(const d of DEFS){
      if(neverBlend(d))continue;
      const target=overrideValueFor(d,to);
      if(d[3]===null){
        /* colours flip at the midpoint rather than cross-fading:
           stage and ink cross-fading pass through identical grey */
        if(f>=.5)PARAMS[d[1]]=target;
        continue;
      }
      const cur=PARAMS[d[1]];
      PARAMS[d[1]]=snapVal(d,cur+(target-cur)*f);
    }
  }
  /* manual tweaks and preset nested sub-parameters sit above the
     ultra end-blend too: a preset's stated values are exact, even
     in the broken zone (Hyper Hook Horror at ultra 94) */
  for(const k of Object.keys(MANUAL))PARAMS[k]=MANUAL[k];
  if(OVERRIDE!==null)for(const d of DEFS)PARAMS[d[1]]=overrideValueFor(d);
  for(const d of DEFS)root.dataset[d[1]]=String(PARAMS[d[1]]);
  /* layout changes mid-sequence queue visibly, as before */
  if(typeof busy!=='undefined'&&busy){
    for(const k of DEFERRED_KEYS)if(String(prev[k])!==String(PARAMS[k])){
      deferred.add(k);
      const w=document.querySelector('.param[data-param="'+k+'"]');
      if(w)w.classList.add('deferred');
    }
  }
  const layoutKeys=['titles','fontSize','letterSpacing','stageHeight',
    'dotStyle','platformHeight','platformWidth','massVariance'];
  const layoutChanged=layoutKeys.some(k=>String(prev[k])!==String(PARAMS[k]));
  if(layoutChanged&&typeof fitFontPx!=='undefined')fitFontPx=null;
  readParams();
  if(controlsReady&&!busy&&layoutChanged)renderStatic();
  if(syncControlsUI)syncControlsUI();
}
function clearManualAndOverride(){
  for(const k of Object.keys(MANUAL))delete MANUAL[k];
  AUTO_FLOORS.clear();OVERRIDE=null;
}
/* enabling an action writes enable values for parameters that the
   supers currently leave at their off value */
function writeActionFloors(a){
  for(const k of Object.keys(a[6])){
    const d=DEFS.find(x=>x[1]===k);if(!d)continue;
    const offVal=a[5][k],derived=superValueFor(d);
    if((offVal!==undefined&&derived===offVal)||derived===0){
      MANUAL[k]=a[6][k];AUTO_FLOORS.add(k);
    }
  }
}
function syncManagedActions(){
  for(const a of ACTIONS){
    const byWhimsy=a[4]!==null&&SUPER_STATE.whimsy>=a[4];
    const bySuper=a[8]&&SUPER_STATE[a[8][0]]>=a[8][1];
    if(a[4]===null&&!a[8])continue; /* not super-managed */
    const on=!!(byWhimsy||bySuper);
    if(on&&!ACT[a[0]]){ACT[a[0]]=true;writeActionFloors(a);}
    if(!on)ACT[a[0]]=false;
  }
}
function setSuper(k,v){
  /* editing a super releases ultra, first resets override + manual
     tweaks back to the super results, then applies the new value */
  ULTRA=null;ACTIVE_PRESET=null;
  clearManualAndOverride();
  SUPER_STATE[k]=clamp(Math.round(v),0,100);
  syncManagedActions();
  recomputeParams();
}
function setAction(k,on){
  ULTRA=null;ACTIVE_PRESET=null; /* editing below ultra releases it */
  OVERRIDE=null; /* action edit also releases the override first */
  const a=ACTIONS.find(x=>x[0]===k);if(!a)return;
  ACT[k]=!!on;
  for(const key of Object.keys(a[5])){delete MANUAL[key];AUTO_FLOORS.delete(key);}
  for(const key of Object.keys(a[6])){delete MANUAL[key];AUTO_FLOORS.delete(key);}
  if(on)writeActionFloors(a);
  recomputeParams();
}
function setOverride(v){
  if(v!==null){ULTRA=null;ACTIVE_PRESET=null;} /* override edit releases ultra */
  OVERRIDE=v===null?null:clamp(Math.round(v),0,100);
  recomputeParams();
}
/* --- ultra: one parameter, nothing -> insanely broken maxed ---------
   Curve anchors at intensity 0/25/50/62/80/100 (display ultra
   0/31/54/65/81/100 via ultraEffective). The 62 column is the
   shipped default (display 65): whimsy 38 (false start on;
   double-take/pop-out/struggle/escape still off), tempo 52 +
   violence 53 carried by weight 53 + squish 54 (heavier, softer
   bodies absorb the hits), chaos 44 (below neutral: randomness
   restrained so the physics stays consistent), scale 52, hook
   menace 55, dread 46, production 54. Barely Alive (display 25,
   intensity 18) sits just above the first anchor: whimsy ~10,
   every other super below neutral, about half the core checklist.
   The curve is calmer and coupled (violence and weight rise
   together, chaos lags whimsy, tempo never craters or maxes), and
   checklist thresholds are derived from the whimsy curve itself,
   so an action switches on exactly when ultra's whimsy crosses
   its notch. */
const ULTRA_ANCHORS=[0,25,50,62,80,100];
const ULTRA_CURVES={
  whimsy:    [0,14,30,38,66,100],
  tempo:     [44,47,50,52,60,72],
  violence:  [36,42,48,53,66,84],
  weight:    [44,47,50,53,62,74],
  squish:    [40,45,50,54,66,82],
  chaos:     [26,34,41,44,58,78],
  scale:     [45,47,50,52,58,68],
  hook:      [42,46,51,55,68,84],
  dread:     [28,36,43,46,60,80],
  production:[36,42,48,54,64,78],
};
function ultraSuperValue(k,u){
  const ys=ULTRA_CURVES[k];
  for(let n=1;n<ULTRA_ANCHORS.length;n++){
    if(u<=ULTRA_ANCHORS[n]){
      const x0=ULTRA_ANCHORS[n-1],x1=ULTRA_ANCHORS[n];
      return Math.round(ys[n-1]+(ys[n]-ys[n-1])*(u-x0)/(x1-x0));
    }
  }
  return ys[ys.length-1];
}
function ultraActionThreshold(a){
  /* Thresholds are in curve intensity (ultraEffective), compared
     against the display ultra's intensity in setUltra.
     Whimsy-managed actions switch on at the intensity where the
     ultra whimsy curve crosses their notch — the checklist and
     the whimsy super can no longer disagree. Core (default-on)
     actions stagger in at intensity 5..28 (display ~7..34), so
     Barely Alive (25) has about half the core show and Warming
     Up (44) has all of it. Everything is on at intensity 100
     (display 100); the 80/100-notch actions (struggle, heel-dig,
     heat haze, escape, flare) wait for the broken end. */
  if(a[4]!==null){
    const ys=ULTRA_CURVES.whimsy;
    for(let n=1;n<ULTRA_ANCHORS.length;n++){
      if(a[4]<=ys[n]){
        const x0=ULTRA_ANCHORS[n-1],x1=ULTRA_ANCHORS[n];
        const y0=ys[n-1],y1=ys[n];
        return y1===y0?x1:x0+(x1-x0)*(a[4]-y0)/(y1-y0);
      }
    }
    return 100;
  }
  let h=0;for(let n=0;n<a[0].length;n++)h=(h*31+a[0].charCodeAt(n))>>>0;
  return 5+(h%24);
}
/* Ultra/preset edits mid-sequence queue and apply when the sequence
   ends (and fast-forward it): live-mutating every parameter under a
   running choreography was another way every ultra value broke. */
let pendingUltra=null,pendingPreset=null;
function setUltra(v){
  if(typeof busy!=='undefined'&&busy){
    pendingUltra=clamp(Math.round(v),0,ULTRA_MAX);pendingPreset=null;ff=true;
    if(syncControlsUI)syncControlsUI();
    return;
  }
  pendingUltra=null;
  /* editing ultra resets manual tweaks + override first, then sets
     all ten supers and the whole checklist from the curve */
  clearManualAndOverride();
  ULTRA=clamp(Math.round(v),0,ULTRA_MAX);
  const eff=ultraEffective(ULTRA);
  for(const s of SUPER_DEFS)SUPER_STATE[s[0]]=ultraSuperValue(s[0],eff);
  syncManagedActions();
  for(const a of ACTIONS){
    ACT[a[0]]=eff>=ultraActionThreshold(a);
    if(ACT[a[0]])writeActionFloors(a);
  }
  /* the six ultra-derived presets are exactly the curve at their
     ultra value, so landing on one by slider activates it; any
     other ultra value is a plain curve state, no preset */
  ACTIVE_PRESET=(typeof PRESETS!=='undefined'
    &&Object.keys(PRESETS).find(name=>PRESETS[name].ultraDerived
      &&PRESETS[name].ultra===ULTRA))||null;
  recomputeParams();
}
/* --- glyph-shape hitboxes ---------------------------------------------
   Each letter's collision body is its actual glyph ink: the character
   is rasterised once (cached per char/size/font), split into 6
   horizontal slices, and each slice keeps the ink's x-interval. An L
   is narrow at the top and wide at the foot, an I is a thin stem, a
   T is wide at the top — collisions and hook contact test these
   slice boxes, so letters nest into each other's notches instead of
   bouncing off invisible rectangles. bodyWidth/HeightFactor scale
   the slice boxes (default ~0.88/0.92 of the ink). */
const glyphCache={};
function glyphSlices(ch,w,h){
  const cs=(typeof getComputedStyle!=='undefined'&&stage)?getComputedStyle(stage):null;
  const fontKey=cs?(cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily):'700 32px monospace';
  const key=ch+'|'+Math.round(w)+'x'+Math.round(h)+'|'+fontKey;
  if(glyphCache[key])return glyphCache[key];
  let out=null;
  try{
    const cv=document.createElement('canvas');cv.width=96;cv.height=96;
    const g=cv.getContext('2d');
    const fam=cs?cs.fontFamily:'ui-monospace,monospace';
    const wt=cs?cs.fontWeight:'700';
    g.font=wt+' 64px '+fam;g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#000';g.fillText(ch,48,50);
    const img=g.getImageData(0,0,96,96).data;
    let minX=96,maxX=-1,minY=96,maxY=-1;
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      if(img[(y*96+x)*4+3]>40){
        if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
      }
    }
    if(maxX>=0){
      const rows=6,slices=[];
      for(let r=0;r<rows;r++){
        const y0=minY+(maxY-minY+1)*r/rows,y1=minY+(maxY-minY+1)*(r+1)/rows;
        let sx0=96,sx1=-1;
        for(let y=Math.floor(y0);y<Math.ceil(y1);y++)
          for(let x=minX;x<=maxX;x++)
            if(img[(y*96+x)*4+3]>40){if(x<sx0)sx0=x;if(x>sx1)sx1=x;}
        if(sx1>=0)slices.push({
          x0:(sx0-minX)/(maxX-minX+1)-.5,x1:(sx1+1-minX)/(maxX-minX+1)-.5,
          y0:r/rows-.5,y1:(r+1)/rows-.5});
      }
      const adv=Math.max(1,g.measureText(ch).width);
      out={slices:slices.length?slices:[{x0:-.5,x1:.5,y0:-.5,y1:.5}],
        inkWFrac:clamp((maxX-minX+1)/adv,.12,1.05),
        inkHFrac:clamp((maxY-minY+1)/64,.3,1.05)};
    }
  }catch(e){out=null;}
  if(!out)out={slices:[{x0:-.5,x1:.5,y0:-.5,y1:.5}],inkWFrac:.8,inkHFrac:.72};
  glyphCache[key]=out;return out;
}
function letterSliceBoxes(L){
  const cx=wx(L),cyy=cy(L)+L.h*.05;
  const bw=L.w*(L.inkWFrac||.8)*L.sx,bh=L.h*(L.inkHFrac||.72)*L.sy;
  const scaleX=PARAMS.bodyWidthFactor*2*(1-.22*0);
  const scaleY=PARAMS.bodyHeightFactor*2;
  const pad=Math.abs(Math.sin(L.rot*Math.PI/180))*L.h*.16;
  return (L.slices||[{x0:-.5,x1:.5,y0:-.5,y1:.5}]).map(s=>{
    let x0=cx+s.x0*bw,x1=cx+s.x1*bw;
    if(L.mirror<0){const t=cx-(x1-cx);x1=cx-(x0-cx);x0=t;}
    const y0=cyy+s.y0*bh,y1=cyy+s.y1*bh;
    const mx=(x0+x1)/2,my=(y0+y1)/2;
    const hw=Math.max(.6,(x1-x0)/2*scaleX)+pad,hh=Math.max(.6,(y1-y0)/2*scaleY);
    return{x0:mx-hw,x1:mx+hw,y0:my-hh,y1:my+hh,cx:mx,cy:my};
  });
}
/* deepest slice-box overlap between two letters, or null.
   Inline interval maths (no per-substep allocations): this runs for
   every letter pair, every solver iteration, every substep. */
function letterGeom(L,scaleX,scaleY,pad,out){
  out[0]=wx(L);out[1]=cy(L)+L.h*.05;
  out[2]=L.w*(L.inkWFrac||.8)*L.sx;out[3]=L.h*(L.inkHFrac||.72)*L.sy;
  out[4]=scaleX;out[5]=scaleY;out[6]=pad;out[7]=L.mirror;
  return out;
}
function sliceIntervalGeom(g,s,out){
  const cx=g[0],cyy=g[1],bw=g[2],bh=g[3];
  let x0=cx+s.x0*bw,x1=cx+s.x1*bw;
  if(g[7]<0){const t=cx-(x1-cx);x1=cx-(x0-cx);x0=t;}
  const y0=cyy+s.y0*bh,y1=cyy+s.y1*bh;
  const mx=(x0+x1)/2,my=(y0+y1)/2;
  const hw=Math.max(.6,(x1-x0)/2*g[4])+g[6],hh=Math.max(.6,(y1-y0)/2*g[5]);
  out[0]=mx-hw;out[1]=mx+hw;out[2]=my-hh;out[3]=my+hh;out[4]=mx;out[5]=my;
  return out;
}
function sliceInterval(L,s,scaleX,scaleY,pad,out){
  return sliceIntervalGeom(letterGeom(L,scaleX,scaleY,pad,_geom),s,out);
}
const _geom=[0,0,0,0,0,0,0,0],_geomA=[0,0,0,0,0,0,0,0],_geomB=[0,0,0,0,0,0,0,0];
const _ivA=[0,0,0,0,0,0],_ivB=[0,0,0,0,0,0];
function shapeOverlap(A,B){
  const dx0=wx(B)-wx(A),dy0=cy(B)-cy(A);
  if(Math.abs(dx0)>(A.w+B.w)*.75||Math.abs(dy0)>(A.h+B.h)*.8)return null;
  const scaleX=PARAMS.bodyWidthFactor*2*(1-.22*0);
  const scaleY=PARAMS.bodyHeightFactor*2;
  const padA=Math.abs(Math.sin(A.rot*Math.PI/180))*A.h*.16;
  const padB=Math.abs(Math.sin(B.rot*Math.PI/180))*B.h*.16;
  const slicesA=A.slices||[{x0:-.5,x1:.5,y0:-.5,y1:.5}];
  const slicesB=B.slices||[{x0:-.5,x1:.5,y0:-.5,y1:.5}];
  letterGeom(A,scaleX,scaleY,padA,_geomA);
  letterGeom(B,scaleX,scaleY,padB,_geomB);
  let best=null;
  for(const sa of slicesA){
    sliceIntervalGeom(_geomA,sa,_ivA);
    for(const sb of slicesB){
      sliceIntervalGeom(_geomB,sb,_ivB);
      const ox=Math.min(_ivA[1],_ivB[1])-Math.max(_ivA[0],_ivB[0]);
      if(ox<=0)continue;
      const oy=Math.min(_ivA[3],_ivB[3])-Math.max(_ivA[2],_ivB[2]);
      if(oy<=0)continue;
      const pen=Math.min(ox,oy);
      if(!best||pen>best.pen){best={pen,overlapX:ox,overlapY:oy,dx:_ivB[4]-_ivA[4],dy:_ivB[5]-_ivA[5]};
        if(pen>=9)return best; /* deep enough: direction is settled */}
    }
  }
  return best;
}
function distSegBox(ax,ay,bx,by,box){
  const ptBox=(px,py)=>{
    const qx=clamp(px,box.x0,box.x1),qy=clamp(py,box.y0,box.y1);
    return[Math.hypot(px-qx,py-qy),qx,qy];
  };
  const abx=bx-ax,aby=by-ay,len2=abx*abx+aby*aby||1;
  const t=clamp(((box.cx-ax)*abx+(box.cy-ay)*aby)/len2,0,1);
  const px=ax+abx*t,py=ay+aby*t;
  let best=ptBox(px,py);best=[best[0],px,py];
  for(const e of[[ax,ay],[bx,by]]){
    const d=ptBox(e[0],e[1]);if(d[0]<best[0])best=[d[0],e[0],e[1]];
  }
  return best; /* [distance, closest segment x, y] */
}
/* --- auto incoming timing ----------------------------------------------
   The push-in delay is derived from how long the old letters will
   actually stay on screen: yell phase + follower run + pileup beats
   + hook entry/grip, minus a comedic overlap (the new title arrives
   while the old one is being dragged off). Slow the show down —
   longer gaps, holds, beats, slower hook — and the push-in waits
   proportionally longer. incomingDelay is now an offset around the
   auto value (1200 = exactly auto). */
function estimateIncomingDelay(yellN){
  const P=PARAMS,W=stageW()||360;
  const yellPhase=act('yell')?yellN*(P.yellGap+340):yellN*300;
  const follower=(W*.55)/Math.max(40,P.followerRunSpeed*P.followerGain)*1000;
  /* pileup beats overlap each other and the hook entry now, so the
     estimate caps them instead of summing a queue of little waits
     while the jammed letters sit there */
  let beats=Math.min(P.pileSettleTime,420)+(P.whimsy/100)*360*P.whimsyBeatGain;
  if(act('domino-gossip'))beats+=110;
  if(act('peekaboo'))beats+=120;
  if(act('bad-stacking'))beats+=120;
  if(act('pile-collapse'))beats+=180*P.pileCollapseChance;
  beats=Math.min(beats,760);
  if(act('hook-telegraph'))beats+=Math.min(P.hookTelegraph,700);
  if(act('hook-fishing'))beats+=P.hookFishing*3.4;
  const hook=(W/Math.max(60,P.hookSpeed*1.25))*1000+P.hookLowerTime+P.hookGripTime;
  const toDrag=yellPhase+follower+beats+hook;
  const overlap=P.incomingDuration*.62+P.whimsy*7;
  const auto=clamp(toDrag-overlap,0,8000);
  return{auto:Math.round(auto),overlap:Math.round(overlap),
    toDrag:Math.round(toDrag),
    effective:Math.round(clamp(auto+(P.incomingDelay-1200),0,9500))};
}
/* --- presets: ultra value + nested supers/checklist/sub-params -----
   21 presets. Every preset has an ultra value (0..100) AND nested
   values: all ten supers, a checklist on/off set, and pacing/hook
   sub-parameters (params). Applying one sets ultra to its value and
   then the nested profile on top — ultra stays at the preset's
   number until something below it is edited. The six ultraDerived
   presets are exactly the ultra curve at their value (nested supers
   are the curve values there, checklist from the ultra thresholds),
   so moving the slider onto 0/25/44/65/87/100 lands on them.
   Design rules:
   1. Push one or two supers, keep the rest near neutral or
      compensating — violence is carried by weight + squish, tempo
      by low chaos, whimsy by low dread unless dread is the point.
      A preset is an identity, not a volume knob. Its ultra value
      is the overall intensity of that identity.
   2. No actions:'all' except the ultra maximum. Each preset names
      the checklist actions it switches on or off; the checklist is
      half the identity.
   3. Scale stays in 40..62 for profile presets, so stage heights
      land 161..187px and fonts 19..23px: distinct, never blown up.
   4. Pacing params keep the pileup snappy: short pile settle, yell
      gaps that do not strand jammed letters, incoming overlap.
      Hook Horror (and Hyper) spend their time on the hook instead.
   5. Hook horror, lesser dose: Unhinged, Physics Apocalypse,
      Precision Machine and Slow-Motion Disaster each borrow part of
      it (telegraph / tension / resistance / cling / release kick /
      fishing / snagging) at lower menace than Hook Horror itself. */
const PRESETS={
 'Slightly Excessive (default)':{ultra:65,ultraDerived:true,
   supers:{whimsy:38,tempo:52,violence:53,weight:53,squish:54,chaos:44,scale:52,hook:55,dread:46,production:54},
   actions:{},params:{pileSettleTime:220,yellGap:520,incomingDelay:1100,dustGain:0.9}},
 'Absolute Nothing':{ultra:0,ultraDerived:true,
   supers:{whimsy:0,tempo:44,violence:36,weight:44,squish:40,chaos:26,scale:45,hook:42,dread:28,production:36},
   actions:{},params:{pileSettleTime:120,yellGap:450,incomingDelay:1000}},
 'Barely Alive':{ultra:25,ultraDerived:true,
   supers:{whimsy:10,tempo:46,violence:40,weight:46,squish:44,chaos:32,scale:46,hook:45,dread:34,production:40},
   actions:{},params:{pileSettleTime:180,yellGap:500,incomingDelay:1050,dustGain:0.6}},
 'Warming Up':{ultra:44,ultraDerived:true,
   supers:{whimsy:23,tempo:49,violence:45,weight:49,squish:48,chaos:38,scale:49,hook:49,dread:40,production:45},
   actions:{},params:{pileSettleTime:200,yellGap:520,incomingDelay:1100,dustGain:0.8}},
 'Full Send':{ultra:87,ultraDerived:true,
   supers:{whimsy:76,tempo:63,violence:71,weight:65,squish:71,chaos:64,scale:61,hook:73,dread:66,production:68},
   actions:{},params:{pileSettleTime:180,yellGap:420,incomingDelay:900,dustGain:1.1}},
 'Insanely Broken':{ultra:100,ultraDerived:true,
   supers:{whimsy:100,tempo:72,violence:84,weight:74,squish:82,chaos:78,scale:68,hook:84,dread:80,production:78},
   actions:{},params:{pileSettleTime:160,yellGap:380,incomingDelay:800}},
 'Factory Defaults':{ultra:36,
   supers:{whimsy:0,tempo:50,violence:50,weight:50,squish:50,chaos:50,scale:50,hook:50,dread:50,production:50},
   actions:null,params:{pileSettleTime:240,yellGap:550,incomingDelay:1200}},
 /* calm, readable, everything earns its place */
 'Sensible':{ultra:32,supers:{whimsy:12,tempo:48,violence:38,weight:56,squish:44,chaos:30,scale:44,hook:46,dread:34,production:46},
   actions:{'leader-ego':0,'yell-echoes':0,'yell-backfire':0,'look-back':0,'domino-gossip':0,'understudy':0,'bad-stacking':0,'playing-dead':0,'entanglement':0,'peekaboo':0,'hook-fishing':0,'hook-snagging':0,'hook-second-thoughts':0,'hook-leave-behind':0,'pusher-stamp':0,'pusher-double-tap':0,'furnace-appetite':0,'furnace-burp':0,'witness-protection':0,'solidarity':0,'furnace-rejects':0,'jump-dodge':0,'mock-return':0},
   params:{pileSettleTime:180,yellGap:500,incomingDelay:1050,dustGain:0.7,slipChance:0.08,maxYanks:2}},
 /* whimsy + chaos pushed, weight dropped so it floats apart;
    lesser hook horror: menace up, telegraph/miss/overshoot on */
 'Unhinged':{ultra:78,supers:{whimsy:78,tempo:58,violence:66,weight:46,squish:68,chaos:72,scale:56,hook:72,dread:58,production:58},
   actions:{'false-start':1,'head-shake':1,'double-take':1,'domino-ripple':1,'pop-out':1,'backwards-letter':1,'stubborn-dawdle':1,'edge-avoidance':1,'pile-collapse':1,'clumpiness':1,'impact-anticipation':1,'aftershock':1,'recovery-wobble':1,'collision-personality':1,'impact-chain':1,'staggered-entrance':1,'pusher-recoil':1,'pusher-impact':1,'hook-telegraph':1,'hook-miss':1,'hook-overshoot':1,'hook-resistance':1,'letter-cling':1,'hook-tension':1,'release-kick':1,'heat-haze':1,'furnace-pulse':1,'solidarity':0,'witness-protection':0,'title-hold':0},
   params:{pileSettleTime:160,yellGap:430,incomingDelay:900,hookTelegraph:350,hookMissChance:0.18,hookOvershoot:45,hookResistance:0.3,hookTension:0.35,letterCling:0.35,releaseKick:0.35,slipChance:0.18}},
 /* violence maxed but carried by weight: heavy things hitting hard;
    lesser hook horror: a heavy hook that snags and clings */
 'Physics Apocalypse':{ultra:76,supers:{whimsy:30,tempo:62,violence:85,weight:72,squish:58,chaos:55,scale:54,hook:78,dread:45,production:40},
   actions:{'pile-collapse':1,'collision-personality':1,'impact-chain':1,'aftershock':1,'recovery-wobble':1,'clumpiness':1,'impact-anticipation':1,'hook-telegraph':1,'hook-overshoot':1,'hook-tension':1,'hook-resistance':1,'letter-cling':1,'release-kick':1,'leader-ego':0,'yell-echoes':0,'understudy':0,'domino-gossip':0,'peekaboo':0,'hook-fishing':0,'pusher-stamp':0,'furnace-appetite':0,'furnace-burp':0,'witness-protection':0,'furnace-rejects':0},
   params:{pileSettleTime:140,yellGap:400,incomingDelay:850,hookTelegraph:300,hookOvershoot:55,hookResistance:0.38,hookTension:0.42,letterCling:0.3,releaseKick:0.45,hookImpulse:340}},
 /* slow, heavy, dread up, long titles, nobody is having fun */
 'Miserable Title':{ultra:42,supers:{whimsy:8,tempo:38,violence:34,weight:64,squish:38,chaos:36,scale:40,hook:50,dread:72,production:70},
   actions:{'heat-haze':1,'furnace-pulse':1,'leader-ego':0,'yell-echoes':0,'look-back':0,'understudy':0,'domino-gossip':0,'peekaboo':0,'bad-stacking':0,'jump-dodge':0,'hook-fishing':0,'pusher-stamp':0,'furnace-burp':0,'mock-return':0},
   params:{pileSettleTime:320,yellGap:650,incomingDelay:1350,dustGain:0.6,slipChance:0.1}},
 /* almost no weight, very soft: letters drift and bounce gently */
 'Featherweight Farce':{ultra:55,supers:{whimsy:55,tempo:56,violence:48,weight:24,squish:74,chaos:52,scale:48,hook:52,dread:30,production:52},
   actions:{'pop-out':1,'backwards-letter':1,'clumpiness':1,'recovery-wobble':1,'staggered-entrance':1,'pusher-recoil':1,'hook-resistance':0,'hook-tension':0,'solidarity':0},
   params:{pileSettleTime:200,yellGap:480,incomingDelay:1000,dustGain:0.8}},
 /* the opposite: dense, stiff, slow, immovable */
 'Lead Boots':{ultra:52,supers:{whimsy:18,tempo:40,violence:58,weight:82,squish:30,chaos:34,scale:56,hook:60,dread:44,production:48},
   actions:{'hook-resistance':1,'pop-out':0,'backwards-letter':0,'jump-dodge':0,'mock-return':0,'peekaboo':0,'bad-stacking':0,'playing-dead':0},
   params:{pileSettleTime:260,yellGap:560,incomingDelay:1200,hookResistance:0.35,dustGain:1.1}},
 /* no yelling, no furnace theatre, production stripped back */
 'Silent Film':{ultra:40,supers:{whimsy:34,tempo:52,violence:44,weight:50,squish:56,chaos:40,scale:46,hook:50,dread:22,production:28},
   actions:{'double-take':1,'domino-ripple':1,'yell':0,'yell-echoes':0,'yell-backfire':0,'understudy':0,'domino-gossip':0,'furnace-appetite':0,'furnace-burp':0,'furnace-react':0},
   params:{pileSettleTime:200,yellGap:500,incomingDelay:1050,dustGain:0.7}},
 /* dread is the whole show; everything else stays near neutral */
 'Furnace Cult':{ultra:62,supers:{whimsy:48,tempo:46,violence:50,weight:58,squish:47,chaos:50,scale:52,hook:54,dread:88,production:60},
   actions:{'heat-haze':1,'furnace-pulse':1,'furnace-flare':1,'hook-fishing':0,'pusher-stamp':0,'witness-protection':0},
   params:{pileSettleTime:240,yellGap:540,incomingDelay:1150}},
 /* menace exaggerated: it looms, fishes, snags, misses, overshoots,
    hesitates, leaves one behind, and the letters fight back */
 'Hook Horror':{ultra:82,supers:{whimsy:46,tempo:54,violence:66,weight:54,squish:46,chaos:64,scale:54,hook:96,dread:62,production:54},
   actions:{'hook-telegraph':1,'hook-fishing':1,'hook-snagging':1,'hook-second-thoughts':1,'hook-leave-behind':1,'hook-miss':1,'hook-overshoot':1,'hook-resistance':1,'hook-tension':1,'release-kick':1,'letter-cling':1,'jump-dodge':1,'run-away':1,'hook-catch':1,'slip-escape':1,'straggler-cower':1,'mock-return':1,'struggle':1,'domino-gossip':0,'peekaboo':0,'pusher-stamp':0,'furnace-burp':0},
   params:{pileSettleTime:180,yellGap:460,incomingDelay:950,hookTelegraph:650,hookFishing:70,hookSnagging:65,hookSecondThoughts:55,hookLeaveBehind:55,hookMissChance:0.3,hookOvershoot:75,hookResistance:0.5,hookTension:0.62,letterCling:0.55,releaseKick:0.55,slipChance:0.22,maxYanks:3,jumpDodgeAttemptChance:0.45,jumpDodgeSuccessChance:0.5,hookCatchAttemptChance:0.8,hookCatchSuccessChance:0.62,runAwayDelay:260,runAwaySpeed:230,mockReturnChance:0.62,stragglerHold:420}},
 /* hook horror with the dial snapped off: every hook trick at once,
    faster hook, more yanks, letters dodge/run/mock constantly */
 'Hyper Hook Horror':{ultra:94,supers:{whimsy:58,tempo:58,violence:72,weight:58,squish:42,chaos:74,scale:58,hook:100,dread:72,production:58},
   actions:{'hook-telegraph':1,'hook-fishing':1,'hook-snagging':1,'hook-second-thoughts':1,'hook-leave-behind':1,'hook-miss':1,'hook-overshoot':1,'hook-resistance':1,'hook-tension':1,'release-kick':1,'letter-cling':1,'jump-dodge':1,'run-away':1,'hook-catch':1,'slip-escape':1,'escape-attempt':1,'straggler-cower':1,'mock-return':1,'struggle':1,'heat-haze':1,'furnace-pulse':1,'domino-gossip':0,'peekaboo':0,'pusher-stamp':0,'furnace-burp':0,'solidarity':0},
   params:{stageHeight:188,pileSettleTime:140,yellGap:400,incomingDelay:850,hookTelegraph:800,hookFishing:90,hookSnagging:85,hookSecondThoughts:75,hookLeaveBehind:70,hookMissChance:0.42,hookOvershoot:105,hookResistance:0.68,hookTension:0.82,letterCling:0.75,releaseKick:0.75,slipChance:0.3,maxYanks:4,hookSpeed:500,hookPullBoost:1.75,jumpDodgeAttemptChance:0.58,jumpDodgeSuccessChance:0.58,hookCatchAttemptChance:0.9,hookCatchSuccessChance:0.7,runAwayDelay:180,runAwaySpeed:275,runAwayAccel:760,mockReturnChance:0.8,mockDuration:950,stragglerHold:340,dustGain:1}},
 /* production maxed (long titles, numbered dots), tempo dragged */
 'Bureaucracy':{ultra:44,supers:{whimsy:10,tempo:42,violence:36,weight:62,squish:40,chaos:26,scale:58,hook:48,dread:58,production:78},
   actions:{'title-hold':1,'stubborn-dawdle':1,'leader-ego':0,'yell-echoes':0,'look-back':0,'understudy':0,'domino-gossip':0,'peekaboo':0,'bad-stacking':0,'hook-fishing':0,'pusher-stamp':0,'mock-return':0,'jump-dodge':0,'furnace-burp':0},
   params:{pileSettleTime:300,yellGap:620,incomingDelay:1300,dustGain:0.6}},
 /* soft, chaotic, gentle: squash without violence */
 'Toddler Physics':{ultra:58,supers:{whimsy:62,tempo:50,violence:40,weight:36,squish:82,chaos:66,scale:60,hook:44,dread:28,production:56},
   actions:{'pop-out':1,'backwards-letter':1,'clumpiness':1,'recovery-wobble':1,'staggered-entrance':1,'pusher-recoil':1,'pusher-impact':1,'hook-telegraph':0,'hook-miss':0,'hook-resistance':0,'hook-tension':0,'furnace-rejects':0,'witness-protection':0},
   params:{pileSettleTime:180,yellGap:460,incomingDelay:950,dustGain:0.9,slipChance:0.1}},
 /* fast but controlled: tempo + menace, chaos floored;
    lesser hook horror, precision edition: loom + tension, no misses */
 'Precision Machine':{ultra:48,supers:{whimsy:6,tempo:64,violence:46,weight:56,squish:42,chaos:18,scale:46,hook:76,dread:36,production:64},
   actions:{'hook-telegraph':1,'hook-tension':1,'leader-ego':0,'yell-backfire':0,'look-back':0,'understudy':0,'domino-gossip':0,'bad-stacking':0,'entanglement':0,'peekaboo':0,'playing-dead':0,'hook-fishing':0,'hook-snagging':0,'hook-second-thoughts':0,'hook-leave-behind':0,'pusher-double-tap':0,'furnace-burp':0,'witness-protection':0,'mock-return':0,'slip-escape':0,'jump-dodge':0,'hook-miss':0,'hook-overshoot':0},
   params:{pileSettleTime:120,yellGap:380,incomingDelay:900,hookTelegraph:250,hookTension:0.4,hookSpeed:490,hookPullBoost:1.65,slipChance:0,dustGain:0.6}},
 /* tempo floored, violence + weight up: impacts in slow motion;
    lesser hook horror at half speed: it looms, drags, clings */
 'Slow-Motion Disaster':{ultra:64,supers:{whimsy:52,tempo:34,violence:68,weight:70,squish:66,chaos:58,scale:62,hook:62,dread:62,production:58},
   actions:{'pile-collapse':1,'aftershock':1,'impact-chain':1,'hook-telegraph':1,'hook-tension':1,'hook-resistance':1,'letter-cling':1,'release-kick':1,'heat-haze':1,'recovery-wobble':1,'pusher-stamp':0,'pusher-double-tap':0},
   params:{pileSettleTime:340,yellGap:680,incomingDelay:1250,hookTelegraph:550,hookResistance:0.42,hookTension:0.45,letterCling:0.4,releaseKick:0.35}},
};
function applyPreset(name){
  const preset=PRESETS[name];if(!preset)return;
  if(typeof busy!=='undefined'&&busy){
    pendingPreset=name;pendingUltra=null;ff=true;
    if(syncControlsUI)syncControlsUI();
    return;
  }
  pendingPreset=null;
  clearManualAndOverride();
  /* every preset sets ultra AND its nested supers/checklist/params;
     ultra stays at the preset's value (it is the profile's overall
     intensity) until something below ultra is edited */
  ULTRA=clamp(Math.round(preset.ultra),0,ULTRA_MAX);
  ACTIVE_PRESET=name;
  for(const s of SUPER_DEFS)SUPER_STATE[s[0]]=preset.supers[s[0]];
  if(preset.ultraDerived){
    /* checklist from the ultra thresholds, exactly as the slider */
    const eff=ultraEffective(ULTRA);
    for(const a of ACTIONS)ACT[a[0]]=eff>=ultraActionThreshold(a);
  }else{
    for(const a of ACTIONS)ACT[a[0]]=!!a[3];
    syncManagedActions();
    if(preset.actions){
      for(const k of Object.keys(preset.actions))ACT[k]=!!preset.actions[k];
    }
  }
  /* an action a preset switches on must actually be able to happen:
     if the supers leave its governing parameter at the off value,
     write the enable value (same as ticking it in the checklist) */
  for(const a of ACTIONS)if(ACT[a[0]])writeActionFloors(a);
  /* nested pacing/hook sub-parameters sit above the super results */
  if(preset.params)for(const k of Object.keys(preset.params))MANUAL[k]=preset.params[k];
  recomputeParams();
}

let PAGES=String(PARAMS.titles).split(',').map(s=>s.trim()).filter(Boolean);
let i=0,busy=false,ff=false;
let speedFactor=PARAMS.speed;
const root=document.querySelector('.cyc');
const stage=root.querySelector('.stage'),dots=root.nextElementSibling;
const prevBtn=root.querySelector('.prev'),nextBtn=root.querySelector('.next');
const reducedMq=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=reducedMq.matches;
if(reducedMq.addEventListener)reducedMq.addEventListener('change',e=>{reduced=e.matches;});
/* Layout parameters cannot apply mid-sequence (they would stale-date
   every measured letter base): changes while busy are queued, marked
   'queued' in the controls, and applied when the sequence ends. */
const DEFERRED_KEYS=new Set(['titles','fontSize','letterSpacing','dotStyle',
  'stageHeight','platformHeight','platformWidth','massVariance']);
const deferred=new Set();
function clearDeferred(){
  deferred.clear();
  document.querySelectorAll('.param.deferred').forEach(w=>{
    w.classList.remove('deferred');
    const o=w.querySelector('output');
    if(o)o.textContent=o.textContent.replace(/ · queued$/,'').replace(/^queued$/,'');
  });
}
const R=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=c=>c.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function readParams(){
  for(const d of DEFS){
    const k=d[1],raw=root.dataset[k];
    if(raw===undefined)continue;
    if(d[3]===null){ /* text / colour / select / toggle */
      PARAMS[k]=(k.indexOf('show')===0)?(raw==='0'?0:1):raw;
    }else{
      const n=parseFloat(raw);
      PARAMS[k]=isNaN(n)?d[6]:clamp(n,d[3],d[4]);
    }
  }
  stage.classList.toggle('no-platform',!PARAMS.showPlatform);
  stage.classList.toggle('no-tpusher',!PARAMS.showTpusher);
  stage.classList.toggle('no-hook',!PARAMS.showHook);
  root.style.setProperty('--stage-bg',PARAMS.stageColor);
  root.style.setProperty('--ink',PARAMS.letterColor);
  root.style.setProperty('--plank',PARAMS.platformColor);
  /* Layout-affecting params apply between sequences, never mid-flight:
     resizing the stage/font under running choreography stale-dates every
     measured letter base. Colours, toggles, speed and physics stay live. */
  if(!busy){
    const titles=String(PARAMS.titles).split(',').map(s=>s.trim()).filter(Boolean);
    if(titles.length)PAGES=titles;
    if(i>=PAGES.length)i=0;
    GROUND=PARAMS.platformHeight;
    ROW=clamp(62+(PARAMS.stageHeight-172)*0.35,56,104);
    stage.style.height=PARAMS.stageHeight+'px';
    /* the auto-fit shrink renderStatic computed wins over the raw
       fontSize parameter: re-applying the parameter here used to wipe
       the shrink on any edit that changed no layout key, overflowing
       long titles at high ultra */
    stage.style.fontSize=fitFontPx?fitFontPx+'px'
      :PARAMS.fontSize>0?Math.max(14,PARAMS.fontSize)+'px':'';
    stage.style.letterSpacing=PARAMS.letterSpacing+'em';
  }
  /* whimsy adds beats; a touch of slowdown on top */
  speedFactor=PARAMS.speed/(1+PARAMS.whimsySlowdown*(PARAMS.whimsy/100))*(ff?PARAMS.speedup:1);
  stage.style.setProperty('--rim-blur',4+'px');
}
/* Choreography runs on the physics sim clock (simMs, advanced by the
   physics loop), not the wall clock: under combined extremes the
   physics dilates time, and waits/beats must dilate with it or the
   choreography outruns the letters. Every wait also has a generous
   wall-clock cap so a hidden tab (rAF paused) can never hang it. */
let simMs=0;
const sleep=ms=>new Promise(res=>{
  const t0=simMs,w0=performance.now();
  const wallCap=ms/Math.max(.05,speedFactor)*3+2500;
  const tick=()=>{if(simMs-t0>=ms||performance.now()-w0>=wallCap)res();
    else setTimeout(tick,8);};
  tick();
});
/* Resolves true when cond lands, false on timeout — callers recover
   (snap/land/mark) instead of assuming the condition happened. */
async function until(cond,timeout){
  const t0=simMs,w0=performance.now();
  const wallCap=timeout*1/Math.max(.05,speedFactor)*3+3000;
  while(!cond()){
    if(simMs-t0>=timeout*1||performance.now()-w0>=wallCap)return cond();
    await sleep(16);
  }
  return true;
}
/* Phase progress 0..1 on the sim clock, wall-stall forced to 1. */
const phase=(t0,w0,dur)=>performance.now()-w0>dur/Math.max(.05,speedFactor)*3+2500
  ?1:clamp((simMs-t0)/Math.max(1,dur),0,1);
let letters=[],oldGroup=[],collideGroups=[],leaderHit=false,lastT=0,leaderRef=null,leaderBraced=false,leaderUMax=1e9,busySince=0,dragStarted=false,heatHazeOn=false;
let fitFontPx=null; /* auto-fit font size renderStatic settled on */
let hookBody=null,currentPlankHalf=0; /* hookBody: swept stroke-capsule collider */
let GROUND=7; /* platform height param: barely any height by default */
let ROW=62; /* letter-row distance from stage bottom; scales with stage height */
let _stageW=0,_platformY=0; /* cached per physics frame: wx()/cy() run
   thousands of times per substep and must not read layout each time */
function stageW(){return _stageW||stage.clientWidth;}
function platformY(){return _platformY||stage.clientHeight-ROW;}
function makeLayer(word,z){
  const layer=document.createElement('div');layer.className='layer';layer.style.zIndex=z;layer.style.paddingBottom=ROW+'px';
  layer.setAttribute('aria-hidden','true'); /* stage aria-label announces the title */
  layer.innerHTML=[...word].map(c=>'<span class="ch">'+(c===' '?'&nbsp;':esc(c))+'</span>').join('');
  stage.appendChild(layer);
  const els=[...layer.querySelectorAll('.ch')];
  const sr=stage.getBoundingClientRect();
  return els.map((el,k)=>{
    const r=el.getBoundingClientRect();
    const ch=[...word][k]||' ';
    const glyph=glyphSlices(ch,r.width,r.height);
    return {el,layer,idx:k,ch,slices:glyph.slices,inkWFrac:glyph.inkWFrac,inkHFrac:glyph.inkHFrac,runAwayAt:0,baseCx:r.left+r.width/2-(sr.left+sr.width/2),w:r.width,h:r.height,
      x:0,y:0,yOff:0,targetYOff:0,vx:0,vy:0,rot:0,vrot:0,targetRot:0,hopY:0,
      sx:1,sy:1,vsx:0,vsy:0,targetSx:1,targetSy:1,mirror:1,mirrorTarget:1,
      floorY:0,air:false,walking:false,desired:0,cap:0,accel:160,
      mass:R(1-PARAMS.massVariance,1+PARAMS.massVariance),
      gait:R(0,6.28),gaitHz:R(2.25-.35,2.25+.35),hop:R(Math.max(0,4.25-1.25),4.25+1.25),tilt:R(Math.max(0,6.75-1.75),6.75+1.75),personality:R(-1,1),
      tremble:0,trembled:false,collided:false,pileHit:false,ducked:false,jammed:false,blockedMs:0,lastDustAt:-9999,
      lastHit:0,hookLocal:null,cleared:false};
  });
}
function renderDots(){
  if(PARAMS.dotStyle==='none'){dots.textContent='';return;}
  if(PARAMS.dotStyle==='bars'){dots.textContent=PAGES.map((_,k)=>k===i?'▬':'▭').join(' ');return;}
  if(PARAMS.dotStyle==='numbers'){dots.textContent=PAGES.map((_,k)=>k===i?'['+(k+1)+']':String(k+1)).join(' ');return;}
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
}
function renderStatic(refit){
  stage.innerHTML='<div class="dark"></div><div class="glow"></div><div class="plank"></div><div class="ground"></div>'
    +'<div class="tee-shaft"></div><div class="hook-shaft"></div>'
    +'<div class="hook"><svg viewBox="0 0 240 140" width="240" height="140" aria-hidden="true">'
    +'<path d="M238 34 H96 a38 38 0 1 0 38 38" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg></div>'
    +'<div class="glow glowtop"></div><div class="tee" aria-hidden="true"></div><div class="yell" aria-hidden="true"></div>'
    +'<canvas class="hitbox-canvas" aria-hidden="true"></canvas>';
  letters=makeLayer(PAGES[i],3);oldGroup=letters;collideGroups=[];hookBody=null;fitPlank(letters);
  const hcv=stage.querySelector('.hitbox-canvas');
  if(hcv)hcv.style.display=showHitboxes?'block':'none';
  if(!refit&&stageW()>0&&letters.length){
    /* auto-fit: shrink the font so the LONGEST title fits the stage —
       font size / letter spacing / long titles can never clip letters */
    const wordW=Math.max(...letters.map(L=>L.baseCx+L.w/2))-Math.min(...letters.map(L=>L.baseCx-L.w/2));
    const longest=Math.max(...PAGES.map(t=>t.length));
    const estW=wordW*Math.max(1,longest/Math.max(1,PAGES[i].length));
    if(estW>stageW()-16){
      const cur=parseFloat(getComputedStyle(stage).fontSize)||20;
      fitFontPx=Math.max(11,Math.floor(cur*(stageW()-16)/estW));
      stage.style.fontSize=fitFontPx+'px';
      renderStatic(true);return;
    }
    fitFontPx=parseFloat(getComputedStyle(stage).fontSize)||fitFontPx;
  }
  const groundEl=stage.querySelector('.ground');
  if(groundEl)groundEl.style.top=(platformY()+GROUND)+'px';
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  renderDots();
}
function fitPlank(group,animate){ /* platform barely longer than the word */
  const W=stageW();if(!W||!group.length)return;
  const charW=group.reduce((a,L)=>a+L.w,0)/group.length;
  const half=Math.max(...group.map(L=>Math.abs(L.baseCx)+L.w/2))+PARAMS.platformWidth*charW;
  currentPlankHalf=half;
  const plank=stage.querySelector('.plank');
  if(!animate)plank.style.transition='none';
  plank.style.left='50%';plank.style.right='auto';plank.style.width=(half*2)+'px';plank.style.top=platformY()+'px';
  if(!animate){void plank.offsetWidth;plank.style.transition='';}
}
function wx(L){return stageW()/2+L.baseCx+L.x;}
function uPos(L,dir){return dir*(L.baseCx+L.x);} /* coordinate toward exit */
function cy(L){return platformY()+L.y+L.yOff+L.hopY-L.h/2;} /* body centre y */
let lastDustGlobal=-9999;
function dust(L,n){
  n=Math.min(3,Math.round(n*PARAMS.dustGain));if(n<=0)return;
  /* dust is a hard-impact event, not a state: a jammed/held letter
     does not keep puffing while it sits in the pile or the scoop,
     no letter dusts more than ~once a second, and the whole stage
     dusts at most ~6 times a second however many letters land */
  const held=L.jammed||L.hookLocal;
  if(held&&n<2)return;
  if(simMs-L.lastDustAt<(held?1600:760))return;
  if(simMs-lastDustGlobal<150)return;
  if(stage.querySelectorAll('.dust').length>=22)return; /* DOM cap */
  L.lastDustAt=simMs;lastDustGlobal=simMs;
  for(let k=0;k<n;k++){
    const d=document.createElement('div');d.className='dust';
    d.style.left=(wx(L)+R(-12,12)*1)+'px';
    d.style.top=(platformY()+L.floorY-4)+'px';
    stage.appendChild(d);
    d.animate([{transform:'translate(0,0) scale(1)',opacity:.8},
      {transform:'translate('+R(-26,26)*1+'px,'+R(-16,-4)*1+'px) scale('+R(1.6,2.6)+')',opacity:0}],
      {duration:R(320,560)*1,easing:'ease-out'}).finished.then(()=>d.remove());
  }
}
function draw(L){
  const speed=Math.abs(L.vx);
  /* gait follows ACTUAL speed with no floor: a jammed or held letter
     (walking into the pile, gripped in the scoop) does not bounce
     and tilt like it is running on the spot */
  const gaitAmt=(L.walking&&!L.air&&!L.jammed&&!L.hookLocal)?clamp(speed/58,0,1.25):0;
  const hop=-Math.abs(Math.sin(L.gait))*L.hop*PARAMS.gaitBounce*gaitAmt;
  const hz=heatHazeOn&&PARAMS.furnaceHeatHaze>0?Math.sin(performance.now()/90+L.idx*1.7)*PARAMS.furnaceHeatHaze*2.4:0;
  L.hopY=hop;
  const tilt=Math.sin(L.gait)*L.tilt*Math.min(gaitAmt,1.2);
  const trAmp=Math.min(L.tremble,2.2);
  /* smoothed jitter: re-randomising full amplitude every frame read
     as violent shaking; a low-passed wobble reads as a tremble */
  L._trX=((L._trX||0)*.55+(trAmp>.02?R(-1,1)*trAmp:0)*.45);
  L._trY=((L._trY||0)*.55+(trAmp>.02?R(-.6,.6)*trAmp:0)*.45);
  L._trR=((L._trR||0)*.55+(trAmp>.02?R(-1,1)*trAmp*0.5:0)*.45);
  const tr=L._trX,trY=L._trY,trR=L._trR;
  L.el.style.transform='translate('+(L.x+tr+hz)+'px,'+(L.y+L.yOff+hop+trY)+'px) rotate('
    +(L.rot+tilt+trR)+'deg) scale('+(L.mirror*L.sx)+','+(L.sy*(heatHazeOn?1+hz*.012:1))+')';
}
function jump(L,v){ /* v is tuned at gravity 1600; scale so jump HEIGHT
  holds at any gravity — gravity then controls fall snappiness only */
  if(!L.air){L.air=true;L.vy=-v*Math.sqrt(PARAMS.gravity/1600);L.trembled=true;}}
function stepOff(L,dir,vx){ /* barely any height: step off, fall GROUND px, no hop up */
  L.floorY=GROUND;L.air=true;L.vy=R(0,8*2);L.vx=dir*vx;
}
function step(L,dt,dir){
  /* pushed or walked past the plank end while standing on it: fall the drop */
  if(busy&&!dragStarted&&!L.air&&L.floorY===0&&oldGroup.includes(L)
     &&Math.abs(L.baseCx+L.x)>currentPlankHalf+2){
    L.floorY=GROUND;L.air=true;L.vy=0;
  }
  /* follower running along the platform: hop over a letter still standing
     in the way instead of passing through it (collisions are real) */
  if(L.walking&&!L.air&&L.floorY===0&&L!==leaderRef&&collideGroups.includes(oldGroup)){
    for(const o of oldGroup){
      if(o===L)continue;
      const du=uPos(o,dir)-uPos(L,dir);
      if(du>2&&du<(L.w+o.w)/2+24&&Math.abs(cy(o)-cy(L))<(L.h+o.h)/2-2){
        jump(L,Math.max(Math.sqrt(2*1600*(L.h*.92+4)),Math.sqrt(2*1600*(L.h*1.05+6))*PARAMS.hopOverGain));
        L.vx=dir*Math.max(Math.abs(L.vx),L.desired*1.6);
        break;
      }
    }
  }
  if(L.jammed&&busy&&!dragStarted&&oldGroup.includes(L)&&L!==leaderRef&&!L.hookLocal){
    let gapClear=true;
    for(const o of oldGroup){
      if(o===L||o.cleared)continue;
      const du=uPos(o,dir)-uPos(L,dir);
      if(du>0&&du<(L.w+o.w)/2+17&&Math.abs(cy(o)-cy(L))<(L.h+o.h)/2-2){gapClear=false;break;}
    }
    if(gapClear&&uPos(leaderRef||L,dir)-uPos(L,dir)>70){
      L.jammed=false;L.walking=true;
      L.desired=Math.max(L.baseSpeed||PARAMS.followerRunSpeed,110);
    }
  }
  if(L.walking){
    if(L.runAwayAt&&L.desired<0&&uPos(L,dir)<-stageW()/2+46){
      L.walking=false;L.desired=0; /* cornered at the entry wall */
    }
    const target=dir*L.desired;
    L.vx+=clamp(target-L.vx,-L.accel*dt,L.accel*dt);
    if(Math.abs(L.vx)>8)L.gait+=dt*6.283*L.gaitHz*PARAMS.gaitFreq*clamp(Math.abs(L.vx)/68,0,1.6);
    /* jammed into the pile (or cornered fleeing): stop walking.
       A follower whose desired speed stays high while its actual
       speed collapses against the jam is HELD, not running — it
       stops gaiting, stops shoving dust out of sustained contact,
       and the pileup counts it as arrived. It resumes only if a
       real gap opens ahead of it before the hook drags. */
    if(busy&&!dragStarted&&oldGroup.includes(L)&&L!==leaderRef
        &&Math.abs(L.desired)>45&&Math.abs(L.vx)<20&&!L.air
        &&(L.floorY===GROUND||L.desired<0)){
      L.blockedMs+=dt*1000;
      if(L.blockedMs>230){
        L.jammed=true;L.walking=false;L.desired=0;L.vx*=0.25;L.blockedMs=0;
      }
    }else L.blockedMs=Math.max(0,L.blockedMs-dt*2000);
  }else if(!L.air){
    L.vx*=Math.exp(-PARAMS.groundFriction*dt);
  }
  if(L.air&&PARAMS.airDrag>0)L.vx*=Math.exp(-PARAMS.airDrag*dt);
  /* max velocity is a real ceiling for free letters; gripped letters may
     travel at hook pull speed or the scoop would leave them behind */
  const vCap=L.hookLocal?Math.max(PARAMS.maxVelocity,PARAMS.hookSpeed*PARAMS.hookPullBoost*PARAMS.scoopSpeedGain):PARAMS.maxVelocity;
  L.vx=clamp(L.vx,-vCap,vCap);
  if(!L.walking&&!L.air&&Math.abs(L.vx)<8)L.vx=0; /* sleep: no jitter */
  if(busy&&oldGroup.includes(L)){
    if(PARAMS.edgeAvoidance>0&&!dragStarted){ /* shy from the exit edge */
      const u=uPos(L,dir),wall=stageW()/2-PARAMS.pileupWallMargin;
      if(u>wall-70)L.vx-=dir*PARAMS.edgeAvoidance*(u-(wall-70))*14*dt;
    }
    if(PARAMS.letterClumpiness>0&&!dragStarted)for(const o of oldGroup){
      if(o===L)continue;const dx=wx(o)-wx(L);
      if(Math.abs(dx)<95&&Math.abs(dx)>16)L.vx+=dx*PARAMS.letterClumpiness*2.4*dt;
    }
    if(PARAMS.alphabetEntanglement>0)for(const o of oldGroup){
      if(Math.abs(o.idx-L.idx)!==1)continue;
      const dx=wx(o)-wx(L),want=(L.w+o.w)/2*.92,err=Math.abs(dx)-want;
      if(err>0)L.vx+=Math.sign(dx)*err*(PARAMS.alphabetEntanglement/100)*6*dt;
    }
    if(PARAMS.impactAnticipation>0&&L.walking&&L.floorY===GROUND&&!L.air){
      for(const o of oldGroup){if(o===L)continue;const du=uPos(o,dir)-uPos(L,dir);
        if(du>4&&du<74){L.vsy-=PARAMS.impactAnticipation*26*dt;
          L.tremble=Math.max(L.tremble,PARAMS.impactAnticipation*1.6);break;}}
    }
  }
  L.x+=L.vx*dt;
  /* pileup wall: before the hook drags, no old letter leaves the stage */
  if(busy&&!dragStarted&&oldGroup.includes(L)){
    const wall=stageW()/2-PARAMS.pileupWallMargin,u=uPos(L,dir);
    if(u>wall){L.x-=dir*(u-wall);if(dir*L.vx>0)L.vx*=0.15;}
  }
  if(L.air){
    L.vy+=PARAMS.gravity*dt;L.y+=L.vy*dt;
    if(L.y>=L.floorY&&L.vy>0){
      L.y=L.floorY;
      if(L.vy>235){L.vy=-L.vy*PARAMS.groundBounce*(1+(R(.75,1.25)-1)*1);if(Math.abs(L.vy)<40)L.vy=0;L.vsy-=2.2*PARAMS.landingSquashGain;if(L.vy<-120)dust(L,2);}
      else{L.air=false;L.vsy-=clamp(L.vy/90,1,3.4)*PARAMS.landingSquashGain;L.vsx+=clamp(L.vy/130,.7,2.4)*PARAMS.landingSquashGain;
        if(PARAMS.recoveryWobble>0){L.vsx+=R(-1,1)*PARAMS.recoveryWobble*3.2;L.vrot+=R(-70,70)*PARAMS.recoveryWobble;}
        if(L.vy>260)dust(L,2);else if(L.vy>195)dust(L,1);L.vy=0;}
    }
  }
  /* springs: rotation, squash, slump offset, mirror flip */
  L.vrot+=((L.targetRot-L.rot)*150-L.vrot*15)*dt;L.rot=clamp(L.rot+L.vrot*dt,-PARAMS.maxRotation,PARAMS.maxRotation);
  L.vsy+=((L.targetSy-L.sy)*PARAMS.squashSpring-L.vsy*PARAMS.squashDamping)*dt;L.sy=clamp(L.sy+L.vsy*dt,.6,1.3);
  L.vsx+=((L.targetSx-L.sx)*PARAMS.squashSpring-L.vsx*PARAMS.squashDamping)*dt;L.sx=clamp(L.sx+L.vsx*dt,.55,1.35);
  L.yOff+=(L.targetYOff-L.yOff)*Math.min(1,dt*7);
  L.mirror+=(L.mirrorTarget-L.mirror)*Math.min(1,dt*9);
  if(Math.abs(L.mirrorTarget-L.mirror)<.02)L.mirror=L.mirrorTarget;
  L.tremble*=Math.exp(-PARAMS.trembleDecay*dt);
  /* draw() runs once per physics frame, not per substep */
}
/* --- actual collisions ---------------------------------------------------
   Letters are AABB bodies: every pair in a group is tested, overlap is
   de-penetrated positionally (inverse-mass split; a braced / end-stopped
   leader is heavy) and resolved with an impulse — restitution, friction,
   spin, squash, tremble and dust scaled by impact speed. Nothing passes
   through anything else: followers hop over standing letters, the pileup
   is bodies hitting bodies. */
function invMass(L,dir){
  let m=(L.walking||L.air)?1:PARAMS.standingMass;
  if(L===leaderRef&&(leaderBraced||uPos(L,dir)>=leaderUMax-2))m=PARAMS.bracedMass;
  return m/Math.max(.15,L.mass||1);
}
function impactFx(L,impact){
  const now=simMs;
  const held=L.jammed||L.hookLocal;
  /* sustained contact in the jam/scoop is not a fresh impact: below
     the threshold it produces no squash, no dust, barely a tremble.
     This was the pileup dust machine — every solver iteration of a
     held letter re-triggered impact effects. */
  if(impact<(held?150:58)){
    if(impact>30)L.tremble=Math.max(L.tremble,clamp(impact/160,0,.7)*PARAMS.tremble);
    return;
  }
  L.tremble=Math.max(L.tremble,clamp(impact/80,.6,2.4)*PARAMS.tremble*PARAMS.impactFxGain);
  if(PARAMS.impactChainGain>0&&impact>110)for(const o of letters){
    if(o===L||o.cleared||o.layer!==L.layer)continue;
    const d=Math.abs(wx(o)-wx(L));
    if(d<115)o.tremble=Math.max(o.tremble,clamp(impact/100,0,1.8)*PARAMS.tremble*PARAMS.impactChainGain*(1-d/140));
  }
  if(PARAMS.letterAftershock>0&&impact>120&&busy&&Math.random()<PARAMS.letterAftershock){
    setTimeout(()=>{if(!busy||L.cleared)return;
      L.tremble=Math.max(L.tremble,R(1.6,3.4)*PARAMS.tremble);
      if(!L.air&&Math.random()<.45)jump(L,R(70,140));},R(240,620)/speedFactor);
  }
  if(now-L.lastHit<=(held?420:220))return; /* squash/dust rate limit */
  L.lastHit=now;
  L.vsy-=clamp(impact/95,.7,3)*PARAMS.impactFxGain;L.vsx+=clamp(impact/150,.4,1.8)*PARAMS.impactFxGain;
  if(PARAMS.recoveryWobble>0){L.vsx+=R(-1,1)*PARAMS.recoveryWobble*2.6;L.vrot+=R(-55,55)*PARAMS.recoveryWobble;}
  if(impact>150)dust(L,impact>300?3:impact>220?2:1);
}
function noteHit(a,b,impact,dir){
  if(impact<=35*0.85)return;
  a.collided=b.collided=true;
  if(a.floorY===GROUND&&b.floorY===GROUND){a.pileHit=b.pileHit=true;}
  const leader=a===leaderRef?a:(b===leaderRef?b:null);
  const other=leader===a?b:a;
  if(leader&&other&&other.floorY===GROUND&&impact>35&&!leaderBraced&&!leaderHit){
    leaderHit=true;leader.walking=false;leader.desired=0;
    leader.mirrorTarget=-1;leader.targetRot=dir*R(6,10)*PARAMS.impactFxGain;
  }
}
function collideLetters(group,dir){
  const stiff=PARAMS.collisionStiffness;
  for(let iter=0;iter<4;iter++){
    for(let a=0;a<group.length;a++)for(let b=a+1;b<group.length;b++){
      const A=group[a],B=group[b];
      if(A.cleared||B.cleared)continue;
      const hit=shapeOverlap(A,B); /* glyph-ink slice boxes, not rectangles */
      if(!hit)continue;
      const dx=hit.dx,dy=hit.dy,overlapX=hit.overlapX,overlapY=hit.overlapY;
      const invA=invMass(A,dir),invB=invMass(B,dir),invSum=invA+invB;
      if(overlapX<overlapY){ /* horizontal contact */
        const nx=dx>=0?1:-1;
        A.x-=nx*overlapX*stiff*(invA/invSum);
        B.x+=nx*overlapX*stiff*(invB/invSum);
        const vn=(B.vx-A.vx)*nx;
        if(vn<0){
          const pers=1+((A.personality||0)+(B.personality||0))/2*PARAMS.collisionPersonality;
          const impact=-vn,e=impact>45?clamp(PARAMS.restitution*pers,0,1.2):0;
          const j=-(1+e)*vn/invSum;
          A.vx-=j*nx*invA;B.vx+=j*nx*invB;
          const jt=-(B.vy-A.vy)*(PARAMS.friction*0.72*Math.max(0,pers))/invSum; /* friction */
          A.vy-=jt*invA;B.vy+=jt*invB;
          if(A.vy<-70)A.air=true;
          if(B.vy<-70)B.air=true;
          const spin=(dy>=0?1:-1)*impact*PARAMS.spinFactor*1;
          A.vrot+=spin*R(.18,.45);B.vrot-=spin*R(.18,.45);
          impactFx(A,impact);impactFx(B,impact);
          noteHit(A,B,impact,dir);
          if(impact>PARAMS.hardHitThreshold&&Math.random()<PARAMS.hardHitChance){ /* hard hit: one bounces up */
            const up=A.vx*nx>0?A:B;
            if(!up.air)jump(up,clamp(impact*R(.65,.95),120,235)*PARAMS.hardHitJumpGain);
          }
        }
      }else{ /* vertical contact: landing on / shoving a head */
        const ny=dy>=0?1:-1;
        A.y-=ny*overlapY*stiff*(invA/invSum);
        B.y+=ny*overlapY*stiff*(invB/invSum);
        for(const L of [A,B]){
          if(L.y>L.floorY)L.y=L.floorY;
          if(L.y<L.floorY-1&&!L.air){L.air=true;L.vy=Math.min(L.vy,-20);}
        }
        const vn=(B.vy-A.vy)*ny;
        if(vn<0){
          const pers=1+((A.personality||0)+(B.personality||0))/2*PARAMS.collisionPersonality;
          const impact=-vn,e=impact>60?clamp(PARAMS.restitution*1.15*pers,0,1.2):0;
          const j=-(1+e)*vn/invSum;
          A.vy-=j*ny*invA;B.vy+=j*ny*invB;
          if(A.vy<-70)A.air=true;
          if(B.vy<-70)B.air=true;
          const jt=-(B.vx-A.vx)*PARAMS.friction*Math.max(0,pers)/invSum;
          A.vx-=jt*invA;B.vx+=jt*invB;
          A.vrot+=R(-90,90)*clamp(impact/160,.3,1.4)*PARAMS.spinFactor*1;
          B.vrot+=R(-90,90)*clamp(impact/160,.3,1.4)*PARAMS.spinFactor*1;
          impactFx(A,impact);impactFx(B,impact);
          noteHit(A,B,impact,dir);
        }
      }
    }
  }
}
/* The hook collides as its drawn stroke: capsule segments along the arm
   and the curve (local coords relative to the transform origin 96,72;
   the curve is r=38 around that origin, stroke width 9). Poses are swept
   between the previous and current choreography frame, so a fast yank
   cannot tunnel through a letter. Contact pushes the letter out along
   the stroke normal (gently capped — the hook's back never bulldozes)
   and impulses it with the hook point's velocity, capped by
   hook-impulse. Gripped letters are spring-held in the scoop. */
const HOOK_PTS=[[142,-38],[70,-38],[0,-38]];
for(let deg=-105;deg>=-360;deg-=15){
  const a=deg*Math.PI/180;
  HOOK_PTS.push([38*Math.cos(a),38*Math.sin(a)]);
}
function hookPoint(pt,pose){
  const lx=pose.dir*pt[0],ly=pt[1],r=pose.rot*Math.PI/180;
  const c=Math.cos(r),sn=Math.sin(r);
  return [pose.ox+lx*c-ly*sn,pose.oy+lx*sn+ly*c];
}
function setHook(group,ox,oy,rot,dir,capture,opts){
  const now=simMs; /* sim clock: hook velocity is sim-true under dilation */
  const prev=(hookBody&&hookBody.group===group)?hookBody:{ox,oy,rot,t:now};
  const dt=(now-prev.t)/1000;
  hookBody={group,ox,oy,rot,dir,capture,t:now,
    prevOx:prev.ox,prevOy:prev.oy,prevRot:prev.rot,
    pushCap:((opts&&opts.pushCap)||1.6)*1,
    impulseCap:(opts&&opts.impulseCap)||PARAMS.hookImpulse,
    vx:dt>.003?clamp((ox-prev.ox)/dt,-3200,3200):0,
    vy:dt>.003?clamp((oy-prev.oy)/dt,-3200,3200):0,
    omega:dt>.003?clamp((rot-prev.rot)*Math.PI/180/dt,-14,14):0};
}
/* Draw hook + shaft. The shaft runs from the arm end to beyond the exit
   edge of the stage — the hook extends offscreen, always. */
function drawHook(ox,oy,rot,dir,opacity){
  const hook=stage.querySelector('.hook'),shaft=stage.querySelector('.hook-shaft');
  if(!hook)return;
  hook.style.left=(ox-96)+'px';hook.style.top=(oy-72)+'px';
  hook.style.transform='rotate('+rot+'deg) scaleX('+dir+')';
  hook.style.opacity=opacity;
  if(shaft){
    const W=stageW(),armEnd=ox+dir*128;
    shaft.style.top=(oy-38-4.5)+'px';
    if(dir>0){shaft.style.left=armEnd+'px';shaft.style.width=Math.max(0,W+40-armEnd)+'px';}
    else{shaft.style.left='-40px';shaft.style.width=Math.max(0,armEnd+40)+'px';}
    shaft.style.opacity=opacity;
  }
}
function moveHook(group,ox,oy,rot,dir,capture,opts){
  drawHook(ox,oy,rot,dir,opts&&opts.opacity!==undefined?opts.opacity:1);
  setHook(group,ox,oy,rot,dir,capture,opts);
}
/* Remember where each gripped letter sits in the scoop: evenly spaced
   slots by current order, centred centerOffU (u-space) from the hook
   origin, so letters folded over each other get distinct slots. */
function captureHook(group,gripped,dir,centerOffU){
  if(!hookBody)return;
  const r=hookBody.rot*Math.PI/180,c=Math.cos(r),sn=Math.sin(r);
  const sorted=[...gripped].sort((a,b)=>uPos(a,dir)-uPos(b,dir));
  const spacing=group.reduce((a,L)=>a+L.w,0)/Math.max(1,group.length)*0.82;
  const uOrigin=dir*(hookBody.ox-stageW()/2);
  sorted.forEach((L,k)=>{
    const slotU=uOrigin+centerOffU+(k-(sorted.length-1)/2)*spacing;
    const tx=stageW()/2+dir*slotU;
    const dx=tx-hookBody.ox,dy=cy(L)-hookBody.oy;
    L.hookLocal={x:hookBody.dir*(dx*c+dy*sn),y:(-dx*sn+dy*c)};
  });
  for(const L of group)if(!gripped.includes(L))L.hookLocal=null;
}
function hookCollide(dt){
  const hb=hookBody;if(!hb)return;
  if(hb.capture>0){ /* spring-hold gripped letters in the scoop */
    for(const L of hb.group){
      if(L.cleared||!L.hookLocal)continue;
      const t=hookPoint([L.hookLocal.x,L.hookLocal.y],hb);
      t[0]-=hb.vx*.035*(1+PARAMS.hookTension); /* pendulum lag behind the fast hook */
      const ax=clamp((t[0]-wx(L))*hb.capture-L.vx*14,-4200,4200);
      const ay=clamp((t[1]-cy(L))*hb.capture-L.vy*14,-4200,4200);
      const cap=Math.max(PARAMS.maxVelocity,PARAMS.hookSpeed*PARAMS.hookPullBoost*PARAMS.scoopSpeedGain);
      L.vx=clamp(L.vx+ax*dt,-cap,cap); /* scoop travel speed bound */
      if(L.air||ay<-420){L.vy+=ay*dt;if(L.vy<-60)L.air=true;}
    }
  }
  const poses=[];
  for(const f of [0,.2,.4,.6,.8,1]){
    const pose={ox:hb.prevOx+(hb.ox-hb.prevOx)*f,
      oy:hb.prevOy+(hb.oy-hb.prevOy)*f,
      rot:hb.prevRot+(hb.rot-hb.prevRot)*f,dir:hb.dir};
    poses.push(HOOK_PTS.map(pt=>hookPoint(pt,pose)));
  }
  for(const L of hb.group){
    if(L.cleared)continue;
    const cx=wx(L),cyy=cy(L),r=Math.min(L.w*0.62,L.h*0.52)*PARAMS.captureRadius;
    let best=null;
    for(const pts of poses)for(let k=1;k<pts.length;k++){
      const ax=pts[k-1][0],ay=pts[k-1][1],bx=pts[k][0],by=pts[k][1];
      const abx=bx-ax,aby=by-ay,len2=abx*abx+aby*aby||1;
      const t=clamp(((cx-ax)*abx+(cyy-ay)*aby)/len2,0,1);
      const px=ax+abx*t,py=ay+aby*t;
      const ddx=cx-px,ddy=cyy-py,dist=Math.hypot(ddx,ddy);
      const pen=r+4.5-dist;
      if(pen>0&&(!best||pen>best.pen)){
        const inv=dist>.001?1/dist:0;
        best={pen,px,py,nx:dist>.001?ddx*inv:0,ny:dist>.001?ddy*inv:-1};
      }
    }
    if(best&&best.pen>-24){
      /* glyph-shape refine: the stroke must touch actual ink — it can
         pass through the notch of an L or between a T stem and arms.
         Inline maths, no allocations (runs per substep). */
      const pts=poses[poses.length-1];let shapeBest=null;
      const scaleX=PARAMS.bodyWidthFactor*2*(1-.22*0);
      const scaleY=PARAMS.bodyHeightFactor*2;
      const pad=Math.abs(Math.sin(L.rot*Math.PI/180))*L.h*.16;
      const slices=L.slices||[{x0:-.5,x1:.5,y0:-.5,y1:.5}];
      for(const s of slices){
        sliceInterval(L,s,scaleX,scaleY,pad,_ivA);
        for(let k=1;k<pts.length;k++){
          const ax=pts[k-1][0],ay=pts[k-1][1],bx=pts[k][0],by=pts[k][1];
          const abx=bx-ax,aby=by-ay,len2=abx*abx+aby*aby||1;
          const t=clamp(((_ivA[4]-ax)*abx+(_ivA[5]-ay)*aby)/len2,0,1);
          const px=ax+abx*t,py=ay+aby*t;
          const qx=clamp(px,_ivA[0],_ivA[1]),qy=clamp(py,_ivA[2],_ivA[3]);
          const dist=Math.hypot(px-qx,py-qy);
          const pen=4.5-dist;
          if(pen>0&&(!shapeBest||pen>shapeBest.pen)){
            const nx=_ivA[4]-px,ny=_ivA[5]-py,nl=Math.hypot(nx,ny)||1;
            shapeBest={pen,px,py,nx:nx/nl,ny:ny/nl};
          }
        }
      }
      best=shapeBest;
    }
    if(!best)continue;
    /* de-penetrate gently, capped per substep: contact nudges, the
       hook's back can never bulldoze a letter across the stage */
    const push=Math.min(best.pen,hb.capture>0?1.0:hb.pushCap);
    L.x+=best.nx*push;
    L.y+=best.ny*push;
    if(L.y>L.floorY)L.y=L.floorY;
    if(best.ny<-.25&&best.pen>1)L.air=true;
    const hvx=hb.vx-hb.omega*(best.py-hb.oy);
    const hvy=hb.vy+hb.omega*(best.px-hb.ox);
    const rvx=L.vx-hvx,rvy=L.vy-hvy;
    const vn=rvx*best.nx+rvy*best.ny;
    L.collided=true;L.trembled=true;
    if(vn<0){
      const impact=-vn,dvn=Math.min(-1.18*vn/Math.sqrt(Math.max(.2,L.mass||1)),hb.impulseCap); /* mass-aware */
      L.vx+=dvn*best.nx;L.vy+=dvn*best.ny;
      const tx=-best.ny,ty=best.nx,vt=clamp(rvx*tx+rvy*ty,-320,320); /* friction */
      L.vx-=vt*tx*PARAMS.friction*0.8;L.vy-=vt*ty*PARAMS.friction*0.8; /* fraction, never overshoots */
      L.vrot+=(vt*R(.25,.55)+(best.px-cx)*2.2+R(-40,40))*PARAMS.spinFactor*1; /* contact-offset torque */
      impactFx(L,Math.min(impact,320));
      L.vx=clamp(L.vx,-PARAMS.maxVelocity,PARAMS.maxVelocity);L.vy=clamp(L.vy,-430,430);
      if(L.vy<-80)L.air=true;
    }
  }
}
let physDir=1;
function drawHitboxes(){
  const cv=stage.querySelector('.hitbox-canvas');if(!cv)return;
  const W=stageW(),H=stage.clientHeight;
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  const g=cv.getContext('2d');g.clearRect(0,0,W,H);
  g.strokeStyle='rgba(220,38,38,.85)';g.lineWidth=1;
  for(const L of letters){if(L.cleared)continue;
    for(const b of letterSliceBoxes(L))g.strokeRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);}
  if(hookBody){g.strokeStyle='rgba(37,99,235,.9)';g.lineWidth=2;g.beginPath();
    HOOK_PTS.forEach((pt,k)=>{const p=hookPoint(pt,hookBody);
      if(k===0)g.moveTo(p[0],p[1]);else g.lineTo(p[0],p[1]);});g.stroke();}
}
function physics(t){
  _stageW=stage.clientWidth;_platformY=stage.clientHeight-ROW;
  const raw=Math.min(33/1000,(t-lastT)/1000||.016);lastT=t;
  let dt=raw*speedFactor;
  /* Combined extremes (substep rate x frame cap x speed x velocity):
     cap substeps per frame so CPU stays bounded, and cap the substep
     size so a max-velocity letter moves < ~12px per substep — time
     dilates instead of tunnelling through letters or the hook. */
  const n=clamp(Math.ceil(dt*120),1,72);
  dt=Math.min(dt,n/45);
  simMs+=dt*1000;
  dt/=n;
  for(let s=0;s<n;s++){
    for(const L of letters)if(!L.cleared)step(L,dt,physDir);
    hookCollide(dt);
    for(const g of collideGroups)collideLetters(g,physDir);
  }
  for(const L of letters)if(!L.cleared)draw(L);
  if(showHitboxes)drawHitboxes();
  requestAnimationFrame(physics);
}
async function go(dir){
  if(busy){
    ff=true;readParams();return; /* click again: speed up by data-speedup */
  }
  ff=false;dragStarted=false;readParams(); /* apply deferred layout/titles first */
  if(deferred.size)clearDeferred();
  i=(i+dir+PAGES.length)%PAGES.length;
  if(reduced){renderStatic();return;}
  busy=true;busySince=performance.now();physDir=dir;leaderHit=false;leaderBraced=false;hookBody=null;
  const W20=PARAMS.whimsy>=20,W40=PARAMS.whimsy>=40,W60=PARAMS.whimsy>=60,
        W80=PARAMS.whimsy>=80,W100=PARAMS.whimsy>=100;
  const W=stageW(),s=clamp(W/520,0.75,1.3);
  const old=letters;oldGroup=old;collideGroups=[old]; /* bodies collide from the first step */
  /* re-measure bases at rest so resize cannot stale the choreography */
  const sr=stage.getBoundingClientRect();
  for(const L of old){const r=L.el.getBoundingClientRect();
    L.baseCx=r.left+r.width/2-(sr.left+sr.width/2)-L.x;L.w=r.width;L.h=r.height;
    L.collided=false;L.pileHit=false;L.trembled=false;L.ducked=false;L.hookLocal=null;L.cleared=false;L.jammed=false;L.blockedMs=0;}
  const glow=stage.querySelector('.glow'),glowTop=stage.querySelector('.glowtop');
  const yell=stage.querySelector('.yell');
  for(const g of [glow,glowTop]){
    /* vertical region limited to the character row height, spilling
       furnaceDistance of the stage width in from offscreen */
    const rowH=(old[0]&&old[0].el.offsetHeight)||38;
    g.style.width=(PARAMS.furnaceDistance*100)+'%';
    g.style.top=(platformY()-rowH)+'px';g.style.height=rowH+'px';g.style.bottom='auto';
    g.style[dir>0?'right':'left']='0';g.style[dir>0?'left':'right']='auto';g.style.opacity=0;
  }
  const fade=dir>0?'270deg':'90deg',hue=PARAMS.furnaceHue;
  glow.style.background='linear-gradient('+fade+',hsla('+hue+',100%,78%,.9) 0%,hsla('+hue+',100%,58%,.55) 34%,hsla('+hue+',100%,45%,.22) 62%,transparent 100%)';
  glowTop.style.background='linear-gradient('+fade+',hsla('+hue+',100%,70%,.8) 0%,hsla('+hue+',100%,50%,.3) 55%,transparent 100%)';
  stage.style.setProperty('--rim',(dir*3)+'px');
  stage.style.setProperty('--rim-color','hsla('+hue+',100%,55%,.45)');
  const leader=old[dir>0?old.length-1:0],rest=old.filter(L=>L!==leader);leaderRef=leader;
  const wordHalf=Math.max(...old.map(L=>Math.abs(L.baseCx)+L.w/2));
  const plankHalf=wordHalf+PARAMS.platformWidth*(old.reduce((a,L)=>a+L.w,0)/old.length);
  fitPlank(old);
  /* leader stops well on-screen: pileup jams behind it, hook required.
     Floor: on narrow stages / long words the stop must still be past the
     platform edge, or the leader steps off in place and never bumbles. */
  const uMax=clamp(Math.max(W/2-PARAMS.stopMargin*s,plankHalf+16*s),40,W/2-30*s);
  leaderUMax=uMax;
  const groundEl=stage.querySelector('.ground');
  if(groundEl)groundEl.style.top=(platformY()+GROUND)+'px';
  const uEdge=clamp(plankHalf-6*s,0,Math.max(0,uMax-24*s)); /* platform end, exit side */
  const bumble=PARAMS.bumbleSpeed*s*(1+(R(.94,1.08)-1)*1);
  leader.el.style.zIndex=4;

  if(act('title-hold')&&PARAMS.titleHoldTime>0)await sleep(PARAMS.titleHoldTime); /* title hold */
  /* 1 — exit-side end letter steps to the platform edge, steps off */
  if(act('approach-edge')){
    leader.walking=true;leader.desired=clamp(W*PARAMS.approachSpeedFactor,140,270);leader.accel=720*s;
    if(!await until(()=>uPos(leader,dir)>=uEdge-4,4200)){
      /* recovery: never step off mid-platform — arrive at the edge */
      leader.x=dir*uEdge-leader.baseCx;leader.vx=0;
    }
  }else{leader.x=dir*uEdge-leader.baseCx;leader.vx=0;}
  leader.walking=false;leader.desired=0;
  if(!await until(()=>!leader.air,700)){leader.y=leader.floorY;leader.vy=0;leader.air=false;}
  if(W20&&act('false-start')){ /* whimsy 20: peer down, false start, re-approach, peer again.
       peerChance=0 means nobody peers at any whimsy — false start stays. */
    if(act('peer-down')&&PARAMS.peerChance>0){
      leader.targetRot=dir*R(13,18)*1;leader.targetYOff=5*1;leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
      await sleep(R(140,220)*1);leader.targetRot=0;leader.targetYOff=0;
    }
    leader.walking=true;leader.desired=-R(72,92)*s*PARAMS.falseStartGain;leader.accel=520*s*PARAMS.falseStartGain; /* backwards, still facing the drop */
    if(!await until(()=>uPos(leader,dir)<=uEdge-18*s,700)){leader.x=dir*(uEdge-18*s)-leader.baseCx;leader.vx=0;}
    leader.walking=false;leader.desired=0;
    leader.tremble=Math.max(leader.tremble,R(1.6,2.6)*PARAMS.tremble);
    leader.targetRot=-dir*R(7,11)*1;if(act('head-shake'))await sleep(90*PARAMS.whimsyBeatGain); /* head-shake: nope */
    leader.targetRot=dir*R(5,8)*1;if(act('head-shake'))await sleep(80*PARAMS.whimsyBeatGain);leader.targetRot=0; /* ...fine */
    leader.walking=true;leader.desired=R(135,165)*s*PARAMS.falseStartGain;leader.accel=560*s*PARAMS.falseStartGain;
    if(!await until(()=>uPos(leader,dir)>=uEdge-4,1600)){leader.x=dir*uEdge-leader.baseCx;leader.vx=0;}
    leader.walking=false;leader.desired=0;
    if(!await until(()=>!leader.air,700)){leader.y=leader.floorY;leader.vy=0;leader.air=false;}
    if(act('peer-down')&&PARAMS.peerChance>0){
      leader.targetRot=dir*R(13,18)*1;leader.targetYOff=5*1;leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
      await sleep(R(120,200)*1);leader.targetRot=0;leader.targetYOff=0;
    }
  }
  if((!W20||!act('false-start'))&&act('peer-down')&&Math.random()<PARAMS.peerChance){ /* peer down before stepping off */
    leader.targetRot=dir*R(13,18)*1;leader.targetYOff=5*1;
    leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
    await sleep(R(130,220)*1);leader.targetRot=0;leader.targetYOff=0;
  }
  if(act('crouch')){leader.targetSy=0.78;await sleep(PARAMS.crouchTime);leader.targetSy=1;}
  if(act('step-off-drop'))stepOff(leader,dir,R(38,52)*s*1); /* barely any height, no hop up */
  else{leader.floorY=GROUND;leader.y=GROUND;leader.vx=dir*R(38,52)*s;}
  if(!await until(()=>!leader.air,1100)){leader.y=leader.floorY;leader.vy=0;leader.air=false;}
  await sleep(R(30,70));

  /* 2 — bumble to the stop point, bouncing gait, alternating tilt */
  leader.walking=true;leader.accel=PARAMS.bumbleAccel*s;
  const bumbleUntil=uMax-R(0,10)*s;
  let lookBackAt=performance.now()+R(500,900)/speedFactor;
  await until(()=>{ /* timeout handled by the arrival recovery below */
    const dist=bumbleUntil-uPos(leader,dir);
    leader.desired=clamp(dist*0.82,bumble,PARAMS.bumbleTopSpeed*s);
    if(act('look-back')&&PARAMS.leaderLookBack>0&&performance.now()>lookBackAt){ /* look back */
      lookBackAt=performance.now()+R(650,1150)/speedFactor;
      if(Math.random()<PARAMS.leaderLookBack/100){
        leader.mirrorTarget=-1;leader.tremble=Math.max(leader.tremble,R(.7,1.4)*PARAMS.tremble);
        setTimeout(()=>{if(busy&&!leaderBraced)leader.mirrorTarget=1;},R(220,380)/speedFactor);
      }
    }
    return dist<=3;
  },4200);
  /* recovery: badly short of the stop (physics dilated hard) — arrive,
     or the pileup/hook geometry downstream is built on a fiction */
  if(bumbleUntil-uPos(leader,dir)>60){leader.x=dir*(bumbleUntil-3)-leader.baseCx;leader.vx=0;}
  leader.walking=false;leader.desired=0;leader.mirrorTarget=1;
  await sleep(60);

  /* 3 — mirror around; lean back, then forward, yelling three times
         with a proper delay between yells. Others jump in time and
         tremble; each yell sends a random ~33% of them walking. */
  leader.mirrorTarget=act('mirror-turn')?-1:1;
  await sleep(90);
  if(act('leader-ego')&&PARAMS.leaderEgo>0){ /* pose and preen before yelling */
    leader.targetSy=1+.16*(PARAMS.leaderEgo/100);leader.targetRot=dir*R(4,8)*(PARAMS.leaderEgo/100);
    leader.tremble=Math.max(leader.tremble,R(.5,1.1)*PARAMS.tremble*(PARAMS.leaderEgo/100));
    await sleep(PARAMS.leaderEgo*1.6);
    leader.targetSy=1;leader.targetRot=0;
  }
  const yellN=Math.max(1,Math.round(PARAMS.yellCount));
  /* next title starts being pushed in during the yelling — timing
     auto-derived from how long the old letters stay on screen */
  const incoming=makeLayer(PAGES[i],2);
  incoming[0].layer.style.opacity='0'; /* hidden until push starts */
  letters=[...old,...incoming];
  const tee=stage.querySelector('.tee'),teeShaft=stage.querySelector('.tee-shaft');
  const pushIn=(async()=>{
    const est=estimateIncomingDelay(yellN);lastIncoming=est;
    if(syncControlsUI)syncControlsUI();
    await sleep(est.effective); /* auto delay, sim-ms like every other sleep */
    incoming[0].layer.style.opacity='';
    const dur=R(PARAMS.incomingDuration-200,PARAMS.incomingDuration+200)*(0.85+PARAMS.whimsySlowdown*(PARAMS.whimsy/100))/PARAMS.tPusherSpeed,t0=simMs,w0=performance.now();
    if(tee.getAnimations)tee.getAnimations().forEach(a=>a.cancel());
    if(teeShaft&&teeShaft.getAnimations)teeShaft.getAnimations().forEach(a=>a.cancel());
    tee.textContent=dir>0?'⊣':'⊢';tee.style.opacity='1';tee.style.transform='';
    if(teeShaft){teeShaft.style.opacity='1';teeShaft.style.transform='';}
    const startX=-dir*W*.68;
    for(const L of incoming){
      L.lean=R(PARAMS.incomingLean-2,PARAMS.incomingLean+2);L.tremble=R(.5,1.1)*PARAMS.tremble;
      L.misY=R(-1,1)*PARAMS.pusherMisalignment*.14;
      L.misRot=R(-1,1)*PARAMS.pusherMisalignment*.22;
    }
    while(true){
      const p=phase(t0,w0,dur);
      const stick=p+Math.sin(p*Math.PI*5)*PARAMS.incomingBounce*(1-p); /* stick-slip skid */
      const e=stick*stick*(3-2*stick);
      incoming.forEach((L,k)=>{
        const pk=clamp(e*1.07-k*(.008+PARAMS.staggeredEntrance*.055),0,1);
        const from=startX-dir*L.baseCx*PARAMS.incomingBunch; /* bunched together */
        const to=-L.baseCx*0.18;              /* still squished */
        L.x=from+(to-from)*pk;
        L.sx=L.targetSx=PARAMS.incomingSquish+(1-PARAMS.incomingSquish)*pk;
        L.targetRot=-dir*L.lean*(1-pk*pk*pk)+(L.misRot||0)*pk; /* heels dug in; stop leaning as it is pushed up */
        L.targetYOff=(L.misY||0)*pk;
        L.targetSy=0.97;
        if(p<1&&Math.random()<Math.min(1,0.02))L.tremble=Math.max(L.tremble,R(.5,1.2)*PARAMS.tremble);
      });
      const trail=incoming.reduce((m,L)=>dir>0?Math.min(m,L.baseCx+L.x-L.w/2):Math.max(m,L.baseCx+L.x+L.w/2),dir>0?1e9:-1e9);
      const teeX=W/2+trail-dir*16-8,teeY=platformY()-30;
      tee.style.left=teeX+'px';
      tee.style.top=teeY+'px';
      if(teeShaft){ /* shaft extends offscreen on the entry side */
        teeShaft.style.top=(teeY+15)+'px';
        if(dir>0){teeShaft.style.left='-40px';teeShaft.style.width=Math.max(0,teeX+40+6)+'px';}
        else{teeShaft.style.left=(teeX+22)+'px';teeShaft.style.width=Math.max(0,W+40-(teeX+22))+'px';}
      }
      if(p>=1)break;
      await sleep(16);
    }
    if(PARAMS.pusherImpact>0){ /* arrival thump */
      incoming.forEach(L=>{L.vsy-=3.2*PARAMS.pusherImpact;L.vsx+=1.8*PARAMS.pusherImpact;
        L.tremble=Math.max(L.tremble,R(1.4,2.8)*PARAMS.tremble*PARAMS.pusherImpact);dust(L,2);});
      if(PARAMS.pusherImpact>.45)incoming.forEach(L=>{if(Math.random()<.6)jump(L,R(60,130)*PARAMS.pusherImpact);});
    }
    if(PARAMS.pusherStamp>0){ /* stamp down on the title */
      const baseTop=parseFloat(tee.style.top)||0,stamp=PARAMS.pusherStamp/100;
      tee.animate([{transform:'translate(0,0)'},{transform:'translate(0,'+(17*stamp)+'px)',offset:.45},
        {transform:'translate(0,0)'}],{duration:300/speedFactor,easing:'ease-in-out'});
      incoming.forEach(L=>{L.vsy-=2.6*stamp;dust(L,1);});
      await sleep(300);
    }
    if(PARAMS.pusherRecoil>0){ /* bounce back against the T, then settle */
      const recT0=simMs,recW0=performance.now(),fromX=incoming.map(L=>L.x);
      while(true){
        const rp=phase(recT0,recW0,340);
        const off=-dir*Math.sin(rp*Math.PI)*26*PARAMS.pusherRecoil;
        incoming.forEach((L,k)=>{L.x=fromX[k]+off;});
        if(rp>=1)break;
        await sleep(16);
      }
      incoming.forEach((L,k)=>{L.x=fromX[k];});
    }
    if(PARAMS.pusherDoubleTap>0&&Math.random()<PARAMS.pusherDoubleTap/100){
      const fromX=incoming.map(L=>L.x),tapT0=simMs,tapW0=performance.now();
      while(true){ /* back off, tap again */
        const tp=phase(tapT0,tapW0,420);
        const off=-dir*Math.sin(tp*Math.PI)*15;
        incoming.forEach((L,k)=>{L.x=fromX[k]+off;
          if(tp>.92)L.vsy-=1.6;});
        if(tp>=1)break;
        await sleep(16);
      }
      incoming.forEach((L,k)=>{L.x=fromX[k];dust(L,1);});
    }
    const retract=[{opacity:1,transform:'translate(0,0)'},
      {opacity:0,transform:'translate('+(-dir*70)+'px,0)'}];
    tee.animate(retract,{duration:PARAMS.teeRetractTime/speedFactor,easing:'ease-in',fill:'forwards'});
    if(teeShaft)teeShaft.animate(retract,{duration:PARAMS.teeRetractTime/speedFactor,easing:'ease-in',fill:'forwards'});
  })();
  const shuffled=[...rest].sort(()=>Math.random()-.5);
  const waves=Array.from({length:yellN},()=>[]);
  shuffled.forEach((L,k)=>waves[Math.min(yellN-1,Math.floor(k*yellN/Math.max(1,shuffled.length)))].push(L));
  const understudy=(act('understudy')&&PARAMS.letterUnderstudy>0&&rest.length)
    ?rest[Math.floor(Math.random()*rest.length)]:null;
  const startFollower=async L=>{
    if(PARAMS.letterStubbornness>0){ /* dawdle before obeying */
      L.tremble=Math.max(L.tremble,R(.8,1.8)*PARAMS.tremble*PARAMS.letterStubbornness);
      await sleep(Math.random()*950*PARAMS.letterStubbornness);
      if(dragStarted)return;
    }
    L.el.style.zIndex=4;
    L.baseSpeed=Math.max(bumble*R(1.5,1.85)*PARAMS.followerGain*PARAMS.followerSpeedGain,58*s*1);
    L.cap=Math.max(R(PARAMS.followerCapSpeed-20,PARAMS.followerCapSpeed+20)*s*PARAMS.followerGain,150*s*1);
    L.desired=L.baseSpeed;L.accel=Math.max(300*s*PARAMS.followerGain,140*s*1);L.walking=true;
    if(!await until(()=>uPos(L,dir)>=uEdge-R(Math.max(0,11-9),11+9)*s||dragStarted,5200)
        &&!dragStarted&&L.floorY===0){
      /* recovery: arrive at the platform edge rather than stepping
         off from wherever the timeout caught it */
      L.x=dir*uEdge-L.baseCx;L.vx=0;
    }
    if(dragStarted)return;
    L.walking=false;L.desired=0;
    if(!await until(()=>!L.air||dragStarted,900)&&!dragStarted){
      L.y=L.floorY;L.vy=0;L.air=false; /* land the last hop-over */
    }
    if(dragStarted)return;
    if(L.floorY===0&&act('peer-down')&&Math.random()<PARAMS.peerChance){ /* peer down (any whimsy) */
      L.targetRot=dir*R(13,19)*1;L.targetYOff=5*1;L.tremble=Math.max(L.tremble,R(.8,1.8)*PARAMS.tremble);
      await sleep(R(140,240)*1);L.targetRot=0;L.targetYOff=0;
    }
    if(dragStarted)return;
    if(L.floorY===0){
      if(act('step-off-drop'))stepOff(L,dir,R(46,76)*s*1);
      else{L.floorY=GROUND;L.y=GROUND;L.vx=dir*R(46,76)*s;}
    }
    if(dragStarted)return;
    L.jammed=false;L.blockedMs=0;
    L.desired=Math.max(R(PARAMS.followerRunSpeed-30,PARAMS.followerRunSpeed+30)*s*PARAMS.followerGain,120*s*1);L.walking=true; /* run to the pileup */
  };
  leaderBraced=true; /* early waves may pile into him mid-yell; he holds */
  for(let y=0;y<yellN;y++){
    leader.targetRot=act('yell')?dir*R(10,15)*PARAMS.yellLeanGain:0;leader.targetSy=act('yell')?1+.07*PARAMS.yellStretchGain:1;   /* lean back */
    await sleep(R(120,180));
    leader.targetRot=act('yell')?-dir*R(14,19)*PARAMS.yellLeanGain:0;leader.targetSx=act('yell')?1+.12*PARAMS.yellStretchGain:1;  /* lean in, yell */
    if(understudy&&!understudy.walking){ /* understudy mirrors the yell */
      const u=PARAMS.letterUnderstudy/100;
      understudy.targetRot=-dir*R(8,14)*u;understudy.targetSy=1+.08*u;
      understudy.tremble=Math.max(understudy.tremble,R(1,2)*PARAMS.tremble*u);
      setTimeout(()=>{if(!understudy.walking){understudy.targetRot=0;understudy.targetSy=1;}},520/speedFactor);
    }
    /* plain ! — no circle, low saturation, one at a time, pulsing
       saturation + brightness, flashing once per yell */
    if(yell.getAnimations)yell.getAnimations().forEach(a=>a.cancel());
    yell.textContent='!';
    yell.style.fontSize=PARAMS.yellSize+'px';
    yell.style.color='hsl(0 '+PARAMS.yellSaturation+'% 52%)';
    yell.style.left=(wx(leader)-dir*(leader.w/2+12)-3)+'px';
    yell.style.top=(platformY()+GROUND-leader.h-PARAMS.yellSize-6)+'px';
    leader.tremble=Math.max(leader.tremble,R(1.4,2.2)*PARAMS.tremble*(0.7+0.6*(PARAMS.whimsy/100)));
    yell.style.opacity=act('yell')?'1':'0';
    const pg=1;
    yell.animate([{opacity:1,transform:'translate(0,0) scale('+(1+.15*pg)+')',filter:'saturate('+(1-.55*pg)+') brightness('+(1+.3*pg)+')'},
      {opacity:1,transform:'translate(1px,-1px) scale(1)',filter:'saturate('+(1+.15*pg)+') brightness('+(1+.05*pg)+')',offset:.45},
      {opacity:1,transform:'translate(-1px,0) scale('+(1+.05*pg)+')',filter:'saturate('+(1-.4*pg)+') brightness('+(1+.25*pg)+')',offset:.7},
      {opacity:0,transform:'translate(0,0) scale('+(1-.05*pg)+')',filter:'saturate('+(1-.6*pg)+') brightness('+(1+.35*pg)+')'}],
      {duration:PARAMS.yellFlashTime/speedFactor,easing:'linear',fill:'forwards'});
    for(let ec=0;act('yell')&&act('yell-echoes')&&ec<Math.round(PARAMS.yellEchoCount);ec++){ /* echo !s */
      const echo=document.createElement('div');echo.className='yell';echo.textContent='!';
      echo.style.fontSize=(PARAMS.yellSize*(.72-ec*.13))+'px';
      echo.style.color='hsl(0 '+PARAMS.yellSaturation+'% 52%)';
      echo.style.left=(wx(leader)-dir*(leader.w/2+12+13+ec*11)-3)+'px';
      echo.style.top=(platformY()+GROUND-leader.h-PARAMS.yellSize-6+ec*4)+'px';
      stage.appendChild(echo);
      echo.animate([{opacity:.75},{opacity:.75,offset:.4},{opacity:0}],
        {duration:PARAMS.yellFlashTime*.8/speedFactor,delay:(170+ec*190)/speedFactor,
         easing:'linear',fill:'both'}).finished.then(()=>echo.remove());
    }
    if(act('yell-backfire')&&PARAMS.yellBackfire>0&&Math.random()<PARAMS.yellBackfire/200){ /* blown back */
      leader.vx-=dir*R(120,210)*s;leader.vrot+=R(-160,160)*PARAMS.spinFactor;
      leader.tremble=Math.max(leader.tremble,R(2,3.6)*PARAMS.tremble);
      if(!leader.air)jump(leader,R(80,150));
    }
    rest.forEach((L,k)=>setTimeout(()=>{
      if(act('startle-jump')&&!L.walking&&!L.collided){jump(L,R(150,235)*Math.max(s,.82)*PARAMS.yellJumpGain);}
      L.tremble=Math.max(L.tremble,R(1,2.2)*PARAMS.tremble);
      L.vrot+=R(-90,90)*PARAMS.spinFactor;
    },(k*R(14,46)*1)/speedFactor));
    await sleep(R(160,230));
    waves[y].forEach((L,k)=>setTimeout(()=>startFollower(L),(k*R(60,170)*1)/speedFactor));
    leader.targetRot=0;leader.targetSx=1;leader.targetSy=1;
    if(y<yellN-1)await sleep(PARAMS.yellGap*(1+(R(.9,1.1)-1)*1)); /* real delay between yells */
  }

  /* 4 — leader turns back around, continues slightly slower; followers
         gain speed as they close, until the traffic pileup jams
         on-screen behind the leader. */
  if(W40&&act('double-take')){ /* whimsy 40: double-take before turning */
    leader.targetRot=dir*R(8,12)*1;await sleep(200*PARAMS.whimsyBeatGain);
    leader.targetRot=-dir*R(6,10)*1;leader.tremble=Math.max(leader.tremble,1.6*PARAMS.tremble);
    await sleep(220*PARAMS.whimsyBeatGain);leader.targetRot=0;
  }
  leaderBraced=false;
  leader.mirrorTarget=1;
  if(!leaderHit){leader.walking=true;leader.desired=bumble*R(.76,.86)*PARAMS.resumeSpeedGain;leader.accel=120*s;}
  rest.forEach(L=>{if(L.walking)L.baseSpeed=Math.max(bumble*R(1.42,1.62)*PARAMS.followerGain*PARAMS.followerSpeedGain,54*s*1);});
  await until(()=>{
    if(uPos(leader,dir)>=uMax&&leader.walking){leader.walking=false;leader.desired=0;}
    for(const L of rest){
      if(!L.walking||L.jammed)continue;
      const dist=uPos(leader,dir)-uPos(L,dir);
      L.desired=Math.min(L.cap,L.baseSpeed+Math.max(0,320*s-dist)*PARAMS.pileupGain*PARAMS.followerGain);
    }
    /* every follower body-hit the pileup — or jammed solid against it
       (gentle arrivals / high threshold must not stall the sequence);
       single-letter titles complete when the leader reaches its stop */
    if(PARAMS.alphabetSolidarity>0&&leader.walking&&rest.some(L=>uPos(leader,dir)-uPos(L,dir)>230*s))
      leader.desired*=1-.5*(PARAMS.alphabetSolidarity/100); /* wait for stragglers */
    /* arrived = body-hit the pile, jammed into it (held, no longer
       running on the spot), or slow and close behind the leader.
       Once everyone has arrived the pileup is formed — the hook
       does not wait for the leader to be hit or reach its stop. */
    const arrived=L=>L.pileHit||L.jammed||(L.floorY===GROUND
        &&uPos(leader,dir)-uPos(L,dir)<(leader.w+L.w)*1.7*1.8
        &&Math.abs(L.vx)<65);
    return rest.length===0
      ||(rest.every(arrived)
        &&(leaderHit||uPos(leader,dir)>=uMax-2||rest.every(L=>L.pileHit||L.jammed)));
  },6800);
  /* recovery: pileup never formed (gentle extremes / dilated physics).
     The hook captures by position either way — mark the jam, stop the
     letters, and let the hook do its job instead of dragging runners. */
  if(rest.some(L=>!L.pileHit)){
    for(const L of old){L.pileHit=true;L.vx*=.25;}
    leaderHit=true;
  }
  for(const L of old){L.walking=false;L.desired=0;L.jammed=true;}
  await sleep(Math.min(PARAMS.pileSettleTime,460)); /* brief settle — hook is coming, no lingering jam */
  if(act('domino-gossip')&&PARAMS.dominoGossip>0){ /* ripple through the settled pile */
    [...old].sort((a,b)=>uPos(b,dir)-uPos(a,dir)).forEach((L,k)=>setTimeout(()=>{
      if(Math.random()<PARAMS.dominoGossip/100*.85){
        if(!L.air)jump(L,R(55,115)*(PARAMS.dominoGossip/100+.35));
        L.tremble=Math.max(L.tremble,R(1,2.4)*PARAMS.tremble);
        L.vrot+=R(-70,70)*PARAMS.spinFactor;}
    },k*65/speedFactor));
    await sleep(150);
  }
  if(act('peekaboo')&&PARAMS.pilePeekaboo>0&&rest.length){ /* pop up for a look */
    const peekers=rest.filter(()=>Math.random()<PARAMS.pilePeekaboo/100*.7);
    peekers.forEach((L,k)=>setTimeout(()=>{
      if(!L.air){jump(L,R(150,225));L.mirrorTarget=-1;L.tremble=Math.max(L.tremble,R(1,2)*PARAMS.tremble);
        setTimeout(()=>{L.mirrorTarget=1;},340/speedFactor);}
    },k*130/speedFactor));
    if(peekers.length)await sleep(180);
  }
  if(act('bad-stacking')&&PARAMS.badStackingDecisions>0){ /* try to climb the pile */
    rest.forEach(L=>{if(Math.random()<PARAMS.badStackingDecisions/100*.6&&!L.air){
      jump(L,R(185,265));L.vx=dir*R(70,140)*s;L.vrot+=R(-120,120)*PARAMS.spinFactor;}});
    await sleep(190);
  }
  if(act('pile-collapse')&&PARAMS.pileCollapseChance>0&&Math.random()<PARAMS.pileCollapseChance){
    old.forEach(L=>{L.vx-=dir*R(40,150)*s;if(!L.air&&Math.random()<.6)jump(L,R(80,170));
      L.vrot+=R(-180,180)*PARAMS.spinFactor;L.tremble=Math.max(L.tremble,R(1.6,3)*PARAMS.tremble);dust(L,2);});
    await sleep(240);
  }
  if(W60&&act('pop-out')){ /* whimsy 60: one pops out of the pile, lands back in */
    const pop=rest[Math.floor(Math.random()*rest.length)];
    if(pop){jump(pop,R(170,240)*PARAMS.whimsyJumpGain);pop.vrot+=R(-220,220)*PARAMS.spinFactor;}
    await sleep(190*PARAMS.whimsyBeatGain);
  }
  if(W40&&act('domino-ripple')){ /* whimsy 40: domino ripple hop through the jumble */
    [...old].sort((a,b)=>uPos(b,dir)-uPos(a,dir)).forEach((L,k)=>setTimeout(()=>{
      if(!L.air)jump(L,R(105,165)*PARAMS.whimsyJumpGain);
      L.vrot+=R(-80,80)*PARAMS.spinFactor;L.tremble=Math.max(L.tremble,R(1,2)*PARAMS.tremble);
    },k*75/speedFactor));
    await sleep(Math.min(420,(190+old.length*28)*PARAMS.whimsyBeatGain));
  }
  await Promise.race([pushIn,sleep(850)]); /* hook does not wait on the incoming title; overlap is the joke */
  /* incoming-letter beats run alongside the hook entry/drag instead
     of holding the hook hostage while the pile sits jammed */
  const incomingBeats=(async()=>{
    if(W60&&act('backwards-letter')){ /* whimsy 60: one incoming letter arrived backwards */
      const backwards=incoming[Math.floor(Math.random()*incoming.length)];
      if(backwards){
        backwards.mirrorTarget=-1;
        await sleep(320*PARAMS.whimsyBeatGain);
        backwards.mirrorTarget=1;jump(backwards,R(130,190)*PARAMS.whimsyJumpGain);
        backwards.tremble=Math.max(backwards.tremble,R(1.8,3)*PARAMS.tremble);
        backwards.vrot+=R(-90,90)*PARAMS.spinFactor;
        await sleep(260*PARAMS.whimsyBeatGain);
      }
    }
    if(W80&&act('heel-dig-shuffle')){ /* whimsy 80: heel-dig shuffle, incoming settle one by one */
      incoming.forEach((L,k)=>setTimeout(()=>{
        L.tremble=Math.max(L.tremble,R(1.2,2.4)*PARAMS.tremble);L.vrot+=R(-70,70)*PARAMS.spinFactor;
      },k*90/speedFactor));
      await sleep(320*PARAMS.whimsyBeatGain);
    }
  })();

  /* 5 — the hook. It comes out promptly, shaft extending offscreen,
         slides in overhead past the pileup to just past the leftmost
         letter, lowers behind the group and pulls back slightly
         faster, dragging the jumble off through real stroke collisions
         + capture spring (letters collide with each other throughout).
         A small chance per letter to slip the grip: stragglers get a
         second yank, then a third (guaranteed grip on the last pass). */
  dragStarted=true;collideGroups=[old];
  if(act('playing-dead')&&PARAMS.playingDead>0)old.forEach(L=>{ /* go limp in the scoop */
    if(Math.random()<PARAMS.playingDead/100*.7){
      L.playingDead=true;L.targetRot=R(-1,1)*PARAMS.maxRotation;L.targetSy=.68;L.tremble=0;}});
  if(act('hook-telegraph')&&PARAMS.hookTelegraph>0){ /* loom overhead before entering */
    const teleT0=simMs,teleW0=performance.now();
    while(true){
      const tp=phase(teleT0,teleW0,PARAMS.hookTelegraph);
      const peek=Math.sin(tp*Math.PI);
      drawHook(W/2+dir*(W/2+130-95*peek),platformY()-74,-dir*10,dir,.25+.75*peek);
      old.forEach(L=>{L.tremble=Math.max(L.tremble,peek*R(.6,1.4)*PARAMS.tremble);});
      if(tp>=1)break;
      await sleep(16);
    }
  }
  let remaining=old.filter(L=>!L.cleared);
  let yank=0;
  while(remaining.length){
    /* defensive: anything already offstage counts as taken */
    for(const L of remaining)if(dir>0?wx(L)>W+26:wx(L)<-26){L.cleared=true;L.el.remove();}
    remaining=remaining.filter(L=>!L.cleared);
    if(!remaining.length)break;
    yank++;
    const slip=yank>=Math.max(1,PARAMS.maxYanks)?0
      :PARAMS.slipChance*(yank===1?1:0.35);
    const hookMiss=yank===1&&PARAMS.hookMissChance>0&&Math.random()<PARAMS.hookMissChance;
    let gripped=hookMiss?[]:remaining.filter(()=>Math.random()>=slip);
    if(!hookMiss&&!gripped.length)gripped=[remaining[Math.floor(Math.random()*remaining.length)]];
    if(yank===1&&gripped.length>1&&PARAMS.hookLeaveBehind>0
        &&Math.random()<PARAMS.hookLeaveBehind/100){ /* leave one behind */
      const left=gripped[Math.floor(Math.random()*gripped.length)];
      gripped=gripped.filter(L=>L!==left);
      left.tremble=Math.max(left.tremble,R(1.6,3)*PARAMS.tremble);
    }
    const leftU=Math.min(...remaining.map(L=>uPos(L,dir)));
    const rightU=Math.max(...remaining.map(L=>uPos(L,dir)));
    const targetU=leftU-16+0*(rightU-leftU)*.5;
    const overY=platformY()-74; /* curve clears the heads */
    const gripY=platformY()+GROUND-16; /* curve wraps the group */
    let hookU=W/2+130;  /* starts offscreen */
    let snagged=false;
    /* entry: overhead, steady, slight ease as it reaches the far side */
    let last=simMs;
    const entryTarget=targetU-PARAMS.hookOvershoot;
    const entryW0=performance.now();
    while(hookU>entryTarget){
      if(performance.now()-entryW0>9000/Math.max(.05,speedFactor)+4000){hookU=entryTarget;break;} /* rAF stall */
      const now=simMs,dt=(now-last)/1000;last=now;
      const dist=hookU-entryTarget;
      hookU-=PARAMS.hookSpeed*1.25*clamp(dist/110,0.55,1)*dt; /* swoop in fast */
      if(hookU<entryTarget)hookU=entryTarget;
      moveHook(remaining,W/2+dir*hookU,overY,-dir*10,dir,0,
        {pushCap:1.1,impulseCap:PARAMS.hookImpulse*0.55});
      if(!snagged&&act('hook-snagging')&&PARAMS.hookSnagging>0&&hookU<rightU+30&&hookU>leftU){
        snagged=true;
        if(Math.random()<PARAMS.hookSnagging/100){ /* snag and shake free */
          const snagL=remaining[Math.floor(Math.random()*remaining.length)];
          snagL.tremble=Math.max(snagL.tremble,R(1.2,2.2)*PARAMS.tremble);
          if(!snagL.air)jump(snagL,R(70,140));
          const snagT0=simMs,snagW0=performance.now(),snagDur=R(320,620)*(PARAMS.hookSnagging/100+.4);
          while(true){
            const sp=phase(snagT0,snagW0,snagDur);
            moveHook(remaining,W/2+dir*(hookU+Math.sin(sp*22)*3.5),overY+Math.sin(sp*17)*3,
              -dir*(10+Math.sin(sp*20)*7),dir,0,
              {pushCap:1.1,impulseCap:PARAMS.hookImpulse*0.55});
            if(sp>=1)break;
            await sleep(16);
          }
          last=simMs;
        }
      }
      await sleep(16);
    }
    if(PARAMS.hookOvershoot>0){ /* back up to the real target */
      last=simMs;
      const overW0=performance.now();
      while(hookU<targetU){
        if(performance.now()-overW0>6000/Math.max(.05,speedFactor)+3000){hookU=targetU;break;}
        const now=simMs,dt=(now-last)/1000;last=now;
        hookU+=PARAMS.hookSpeed*.8*dt;
        if(hookU>targetU)hookU=targetU;
        moveHook(remaining,W/2+dir*hookU,overY,-dir*10,dir,0,
          {pushCap:1.1,impulseCap:PARAMS.hookImpulse*0.55});
        await sleep(16);
      }
    }
    /* lower behind the group */
    const lowT0=simMs,lowW0=performance.now();
    while(true){
      const p=phase(lowT0,lowW0,PARAMS.hookLowerTime);
      const e=p*p*(3-2*p);
      moveHook(remaining,W/2+dir*targetU,overY+(gripY-overY)*e,
        -dir*(10-(10-8)*e),dir,0,
        {pushCap:1.3,impulseCap:PARAMS.hookImpulse*0.7});
      if(p>=1)break;
      await sleep(16);
    }
    if(act('hook-fishing')&&PARAMS.hookFishing>0){ /* dangle and bob before gripping */
      const fishT0=simMs,fishW0=performance.now(),fishDur=PARAMS.hookFishing*5.2;
      while(true){
        const fp=phase(fishT0,fishW0,fishDur);
        const bob=Math.sin(fp*Math.PI*2*(1+PARAMS.hookFishing/45))*(4+PARAMS.hookFishing*.14)*(1-fp*.5);
        moveHook(remaining,W/2+dir*targetU,gripY+bob,-dir*8,dir,0,
          {pushCap:1.3,impulseCap:PARAMS.hookImpulse*0.7});
        if(fp>=1)break;
        await sleep(16);
      }
    }
    /* grip: squish into the scoop, spring ramps in */
    captureHook(remaining,gripped,dir,(rightU-leftU)/2+14);
    gripped.forEach(L=>{L.walking=false;L.desired=0;L.jammed=true;L.blockedMs=0;L.runAwayAt=0;L.targetSx*=PARAMS.gripSquish;if(!L.playingDead)L.targetRot+=R(-9,9);
      L.tremble=Math.max(L.tremble,R(1,2.4)*PARAMS.tremble);});
    const sqT0=simMs,sqW0=performance.now();
    while(true){
      const p=phase(sqT0,sqW0,PARAMS.hookGripTime);
      moveHook(remaining,W/2+dir*targetU,gripY,-dir*8,dir,
        PARAMS.hookSpring*(0.3+(1-0.3)*p)*(1+PARAMS.hookTension),{pushCap:1.4});
      if(p>=1)break;
      await sleep(16);
    }
    if(W80&&act('struggle')&&yank===1){ /* whimsy 80: struggle beat in the scoop */
      gripped.forEach(L=>{L.tremble=Math.max(L.tremble,R(2,4)*PARAMS.tremble);
        if(Math.random()<PARAMS.struggleChance)jump(L,R(120,200)*PARAMS.whimsyJumpGain);L.vrot+=R(-160,160)*PARAMS.spinFactor;});
      await sleep(380*PARAMS.whimsyBeatGain);
      captureHook(remaining,gripped,dir,(rightU-leftU)/2+14);
    }
    /* jump-dodge: gripped letters jump to escape the pull; the hook
       may lunge to catch them. Never on the final yank. */
    if(yank<Math.max(1,PARAMS.maxYanks)&&act('jump-dodge')&&gripped.length){
      const dodgers=[];
      for(const L of [...gripped]){
        if(Math.random()<PARAMS.jumpDodgeAttemptChance){
          jump(L,R(195,275));L.vrot+=R(-170,170)*PARAMS.spinFactor;
          L.tremble=Math.max(L.tremble,R(1.8,3.2)*PARAMS.tremble);dust(L,2);
          if(Math.random()<PARAMS.jumpDodgeSuccessChance)dodgers.push(L);
        }
      }
      if(dodgers.length){
        await sleep(270); /* airborne */
        for(const L of dodgers){
          let caught=false;
          if(act('hook-catch')&&Math.random()<PARAMS.hookCatchAttemptChance){
            /* hook lunges down toward the dodger */
            const lungeT0=simMs,lungeW0=performance.now();
            while(true){
              const lp=phase(lungeT0,lungeW0,240);
              const dip=Math.sin(lp*Math.PI);
              moveHook(remaining,W/2+dir*(targetU-dip*14),gripY+dip*20,
                -dir*(8+dip*16),dir,
                PARAMS.hookSpring*(1+PARAMS.hookTension),{pushCap:1.4});
              if(lp>=1)break;
              await sleep(16);
            }
            caught=Math.random()<PARAMS.hookCatchSuccessChance;
          }
          if(caught){
            L.tremble=Math.max(L.tremble,R(2.2,3.8)*PARAMS.tremble);
            captureHook(remaining,gripped,dir,(rightU-leftU)/2+14);
          }else{
            gripped=gripped.filter(g=>g!==L);
            L.hookLocal=null;L.jammed=false;L.blockedMs=0;L.targetSx=1;L.targetSy=1;
            L.runAwayAt=simMs+PARAMS.runAwayDelay; /* cower, then run */
          }
        }
      }
    }
    for(const L of remaining)if(!gripped.includes(L)&&!L.cleared&&!L.runAwayAt)
      L.runAwayAt=simMs+PARAMS.runAwayDelay;
    /* pull back, much faster than entry, letters tumbling with it;
       slipped letters get shoved by the curve but stay on-stage */
    if(yank===1&&gripped.length&&act('hook-second-thoughts')&&PARAMS.hookSecondThoughts>0
        &&Math.random()<PARAMS.hookSecondThoughts/100){ /* hesitate, back up */
      const hesT0=simMs,hesW0=performance.now(),hesDur=R(340,560);
      gripped.forEach(L=>{L.tremble=Math.max(L.tremble,R(1.4,2.8)*PARAMS.tremble);});
      while(true){
        const hp=phase(hesT0,hesW0,hesDur);
        const back=Math.sin(hp*Math.PI)*PARAMS.hookSecondThoughts*.38;
        moveHook(remaining,W/2+dir*(targetU-back),gripY,-dir*8,dir,
          PARAMS.hookSpring*(1+PARAMS.hookTension),{pushCap:1.4});
        if(hp>=1)break;
        await sleep(16);
      }
      hookU=targetU;
    }
    if(PARAMS.hookTension>0)gripped.forEach(L=>{L.targetSy=1+.16*PARAMS.hookTension;});
    let escaped=false;
    last=simMs;
    const pullT0=simMs,pullW0=performance.now();
    /* keep travelling until every gripped letter is actually offstage:
       a weak hook spring / fast pull must not leave letters behind for
       phantom extra yanks when slip chance is 0 */
    while((hookU<W/2+120||gripped.some(L=>!L.cleared))
        &&hookU<W/2+W+280&&simMs-pullT0<12000*1
        &&performance.now()-pullW0<12000*1/Math.max(.05,speedFactor)*3+4000){
      const now=simMs,dt=(now-last)/1000;last=now;
      const rampP=PARAMS.pullRampTime>0?clamp((now-pullT0)/PARAMS.pullRampTime,0,1):1;
      const ramp=0.55+(1-0.55)*Math.pow(rampP,Math.max(.2,1+PARAMS.titleExitEase));
      hookU+=PARAMS.hookSpeed*PARAMS.hookPullBoost*ramp*(1-.42*PARAMS.hookResistance)*dt;
      const rot=-dir*(8+16*clamp((hookU-targetU)/Math.max(1,W),0,1));
      moveHook(remaining,W/2+dir*hookU,gripY,rot,dir,
        PARAMS.hookSpring*(1+PARAMS.hookTension)*(1-.45*PARAMS.hookResistance),
        {pushCap:1.7});
      for(const L of remaining){
        if(L.cleared)continue;
        if(gripped.includes(L)){
          if(!L.playingDead)L.targetRot+=dir*R(1,3.5);
          if(PARAMS.hookResistance>0)L.tremble=Math.max(L.tremble,PARAMS.hookResistance*R(1.2,2.6)*PARAMS.tremble);
          if(Math.random()<Math.min(1,PARAMS.dragTrembleChance))L.tremble=Math.max(L.tremble,R(.8,2)*PARAMS.tremble);
          if(dir>0?wx(L)>W+26:wx(L)<-26){L.cleared=true;L.el.remove();}
        }else{ /* slipped: knocked about, but never carried offstage */
          if(act('run-away')&&L.runAwayAt&&simMs>=L.runAwayAt&&!L.air&&!L.jammed){
            L.walking=true;L.desired=-PARAMS.runAwaySpeed; /* flee entry-ward */
            L.accel=PARAMS.runAwayAccel;
          }
          if(PARAMS.letterCling>0&&gripped.length){ /* cling toward the scoop */
            const gx=gripped.reduce((a,g)=>a+wx(g),0)/gripped.length;
            L.vx+=clamp(gx-wx(L),-90,90)*PARAMS.letterCling*dt*7;
          }
          if(dir*L.vx>PARAMS.slippedCapSpeed)L.vx=dir*PARAMS.slippedCapSpeed;
          const u=uPos(L,dir),wall=W/2-14;
          if(u>wall){L.x-=dir*(u-wall);if(dir*L.vx>0)L.vx*=0.15;}
        }
      }
      if(W100&&act('escape-attempt')&&!escaped&&gripped.length>2&&hookU>rightU){
        escaped=true; /* whimsy 100: one tries to escape mid-drag */
        if(Math.random()<PARAMS.escapeChance){
          const escL=gripped[Math.floor(Math.random()*gripped.length)];
          if(escL&&!escL.cleared){jump(escL,R(200,280)*PARAMS.whimsyJumpGain);
            escL.vrot+=R(-240,240)*PARAMS.spinFactor;dust(escL,3);}
        }
      }
      await sleep(16);
    }
    hookBody=null;
    if(act('release-kick')&&PARAMS.releaseKick>0)remaining.forEach(L=>{ /* kick on release */
      if(L.cleared)return;
      L.vx+=dir*R(90,200)*PARAMS.releaseKick;L.vrot+=R(-150,150)*PARAMS.spinFactor*PARAMS.releaseKick;
      if(!L.air&&Math.random()<.6)jump(L,R(70,150)*PARAMS.releaseKick);
    });
    remaining=remaining.filter(L=>!L.cleared);
    if(remaining.length&&yank>PARAMS.maxYanks+4){
      /* anti-hang guard: unreachable with the pull-completion loop above,
         but a sequence must never yank forever */
      for(const L of remaining){L.cleared=true;L.el.remove();}
      remaining=[];
    }
    if(remaining.length){
      /* stragglers cower where they were left; hook comes back */
      remaining.forEach(L=>{
        L.hookLocal=null;L.jammed=false;L.blockedMs=0;L.targetSx=1;L.targetSy=1;L.playingDead=false;L.mirrorTarget=-1;
        if(!L.runAwayAt)L.runAwayAt=simMs+PARAMS.runAwayDelay;
        L.tremble=Math.max(L.tremble,R(2,4)*PARAMS.tremble);
        if(Math.random()<PARAMS.stragglerJumpChance)jump(L,R(110,180)*PARAMS.stragglerJumpGain);
        L.vrot+=R(-90,90)*PARAMS.spinFactor;
        if(PARAMS.alphabetSolidarity>0&&remaining.length>1){ /* huddle together */
          const cx=remaining.reduce((a,o)=>a+wx(o),0)/remaining.length;
          L.vx+=clamp(cx-wx(L),-80,80)*(PARAMS.alphabetSolidarity/100)*2.2;
        }
      });
      drawHook(W/2+dir*(W/2+160),gripY,-dir*24,dir,0);
      await sleep(R(Math.max(0,PARAMS.stragglerHold-100),PARAMS.stragglerHold+100));
      remaining.forEach(L=>{L.mirrorTarget=1;L.targetRot=R(-6,6);});
    }
  }
  old[0].layer.remove();letters=incoming;oldGroup=incoming;collideGroups=[incoming];
  await incomingBeats;
  await pushIn; /* slow T pusher finishes here — it must never outlive the
                   sequence and fight the settle tween */
  await sleep(130);

  /* 6 — hook yanks back overhead across the new title, tip grazing;
         letters react only on actual stroke contact, and the gentle
         capped push/impulse means its back never wipes them out */
  const yankY=platformY()-PARAMS.yankBackHeight;
  const reacted=new Set();
  let witness=null;
  if(PARAMS.letterWitnessProtection>0&&Math.random()<PARAMS.letterWitnessProtection/100
      &&incoming.length>1){ /* one letter hides */
    witness=incoming[Math.floor(Math.random()*incoming.length)];
    witness.el.style.opacity='.18';witness.targetYOff=7;
  }
  incoming.forEach(L=>{L.collided=false;L.hookLocal=null;});
  const yankT0=simMs,yankW0=performance.now(),yankDur=PARAMS.yankBackTime;
  while(act('yank-back-graze')){
    const p=phase(yankT0,yankW0,yankDur);
    const e=p*p*(3-2*p);
    const hookU=(W/2+110)-(W+240)*e; /* exit side to far side */
    const rot=-dir*(14+38*e);
    moveHook(incoming,W/2+dir*hookU,yankY,rot,dir,0,
      {pushCap:.65,impulseCap:PARAMS.hookImpulse*0.42,
       opacity:p>.93?1-(p-.93)/.07:1});
    for(const L of incoming){
      if(reacted.has(L)||!L.collided)continue;
      reacted.add(L);L.trembled=true;L.targetRot=0; /* contacted: stop leaning */
      if(!L.air)jump(L,R(90,150)*Math.max(s,.82)*PARAMS.yankBackJumpGain);
    }
    if(p>=1)break;
    await sleep(16);
  }
  drawHook(-dir*200,yankY,0,dir,0);hookBody=null;
  if(!await until(()=>incoming.every(L=>!L.air),900))
    incoming.forEach(L=>{L.y=L.floorY;L.vy=0;L.air=false;});
  if(act('mock-return')&&old.length&&Math.random()<PARAMS.mockReturnChance){
    /* a cleared letter returns from off the entry side to mock the
       hook, gloats, then leaves again */
    const src=old[Math.floor(Math.random()*old.length)];
    const mock=document.createElement('span');
    mock.className='ch mock';mock.textContent=src.el.textContent;
    mock.setAttribute('aria-hidden','true');
    stage.appendChild(mock);
    const mockT0=simMs,mockW0=performance.now(),mockDur=PARAMS.mockDuration;
    const inX=dir>0?54:W-54;
    let mocked=false;
    while(true){
      const p=phase(mockT0,mockW0,mockDur);
      const slide=p<.3?p/.3:p>.72?1-(p-.72)/.28:1;
      const e=slide*slide*(3-2*slide);
      const mx=dir>0?-34+(inX+34)*e:W+34-(W+34-inX)*e;
      const hop=(p>=.3&&p<=.72)?Math.abs(Math.sin(p*Math.PI*5))*13:0;
      const trem=(p>=.3&&p<=.72)?R(-1.6,1.6):0;
      mock.style.left=mx+'px';
      mock.style.top=(platformY()-((old[0]&&old[0].h)||34)-hop)+'px';
      mock.style.transform='translate('+trem+'px,0) rotate('+((p>=.3&&p<=.72)?Math.sin(p*Math.PI*6)*9:0)
        +'deg) scaleX('+(dir>0?1:-1)+')';
      if(!mocked&&p>=.34){
        mocked=true;
        yell.textContent='!';yell.style.fontSize=PARAMS.yellSize+'px';
        yell.style.color='hsl(0 '+PARAMS.yellSaturation+'% 52%)';
        yell.style.left=(mx+dir*16)+'px';
        yell.style.top=(platformY()-((old[0]&&old[0].h)||34)-PARAMS.yellSize-16)+'px';
        yell.style.opacity='1';
        yell.animate([{opacity:1},{opacity:1,offset:.55},{opacity:0}],
          {duration:PARAMS.yellFlashTime/speedFactor,easing:'linear',fill:'forwards'});
      }
      if(p>=1)break;
      await sleep(16);
    }
    mock.remove();
  }
  await sleep(R(200,300)*1+PARAMS.furnaceDelay); /* trembling, then the glow */

  /* 7 — incinerator glow offstage; non-tremblers may jump from the light
         and tremble, tremblers slump, then all stand up straight */
  const wasTrembled=incoming.map(L=>L.trembled);
  const dark=stage.querySelector('.dark');
  dark.style.background=dir>0
    ?'linear-gradient(90deg,rgba(5,2,0,.88) 0%,rgba(5,2,0,.72) 55%,rgba(20,6,0,.25) 82%,transparent 100%)'
    :'linear-gradient(270deg,rgba(5,2,0,.88) 0%,rgba(5,2,0,.72) 55%,rgba(20,6,0,.25) 82%,transparent 100%)';
  stage.classList.add('furnace');
  const glowT0=simMs,glowW0=performance.now(),glowDur=PARAMS.furnaceDuration;
  let glowReacted=false,glowReacted2=false,burped=false;
  heatHazeOn=PARAMS.furnaceHeatHaze>0;
  if(PARAMS.furnaceAppetite>0){ /* glow reaches in hungrily */
    const reach=1+(PARAMS.furnaceAppetite/100)*.55;
    glow.style.width=(PARAMS.furnaceDistance*100*reach)+'%';
    glowTop.style.width=(PARAMS.furnaceDistance*100*reach)+'%';
    incoming.forEach(L=>{L.targetRot=dir*R(2,6)*(PARAMS.furnaceAppetite/100);});
  }
  while(true){
    const p=phase(glowT0,glowW0,glowDur);
    /* whimsy 100: glow dips then flares; otherwise one smooth burn */
    const rise=Math.max(.02,0.3),fall=Math.max(rise+.02,0.72);
    let env=(p<rise?p/rise:p<fall?1:1-(p-fall)/Math.max(.02,1-fall))*((W100&&p>.54&&p<.62)?.3:1);
    if(PARAMS.furnacePulse>0)env*=1+PARAMS.furnacePulse*.38*Math.sin(p*Math.PI*7);
    if(PARAMS.furnaceBurp>0&&!burped&&p>=.52){ /* burp: flare + flinch */
      burped=true;
      if(Math.random()<PARAMS.furnaceBurp/100){
        env*=1.9;
        incoming.forEach(L=>{L.tremble=Math.max(L.tremble,R(1.8,3.6)*PARAMS.tremble);
          if(!L.air&&Math.random()<.5)jump(L,R(80,170));dust(L,2);});
      }
    }
    const flick=0.68+Math.random()*.5*1; /* furnace flicker */
    dark.style.opacity=String(clamp(env*0.38*PARAMS.furnaceBrightness,0,.45));
    glow.style.opacity=String(clamp(env*flick*PARAMS.furnaceBrightness,0,0.8));
    glow.style.transform='scaleX('+(1+Math.random()*0.05)+')';
    glowTop.style.opacity=String(clamp(env*flick*0.4*PARAMS.furnaceBrightness,0,.34));
    if(!glowReacted&&p>=0.36){
      glowReacted=true;
      incoming.forEach((L,k)=>{
        if(act('furnace-react')&&!wasTrembled[k]&&Math.random()<PARAMS.reactChance){
          jump(L,R(205,335)*Math.max(s,.82)*PARAMS.reactJumpGain);L.tremble=R(1.2,2.4)*PARAMS.tremble;
          L.vrot+=R(-100,100)*PARAMS.spinFactor;
        }else if(act('furnace-slump')&&wasTrembled[k]){
          L.targetYOff=R(3.5,6)*PARAMS.slumpGain;L.targetSy=1-.13*PARAMS.slumpGain;L.targetRot=R(-5.5,5.5)*PARAMS.slumpGain;
        }
      });
      if(PARAMS.furnaceRejectsOne>0&&Math.random()<PARAMS.furnaceRejectsOne/100
          &&incoming.length>1){ /* spat back out */
        const rej=incoming[Math.floor(Math.random()*incoming.length)];
        rej.vx=-dir*R(150,240)*s;rej.vrot+=R(-220,220)*PARAMS.spinFactor;
        rej.tremble=Math.max(rej.tremble,R(1.2,2.2)*PARAMS.tremble);
        if(!rej.air)jump(rej,R(160,260));dust(rej,3);
      }
    }
    if(W100&&act('furnace-flare')&&!glowReacted2&&p>=0.66){ /* the flare catches a few more */
      glowReacted2=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&!L.air&&Math.random()<PARAMS.flareChance){
          jump(L,R(150,240)*Math.max(s,.82)*1);
          L.tremble=Math.max(L.tremble,R(1.8,3.6)*PARAMS.tremble);
          L.vrot+=R(-80,80)*PARAMS.spinFactor;
        }else if(wasTrembled[k]){
          L.targetYOff=R(5,7.5)*PARAMS.slumpGain;L.targetSy=1-.16*PARAMS.slumpGain; /* slump deeper */
        }
      });
    }
    if(p>=1)break;
    await sleep(30);
  }
  heatHazeOn=false;
  if(witness){witness.el.style.opacity='';witness.targetYOff=0;}
  glow.style.opacity=0;glowTop.style.opacity=0;dark.style.opacity=0;stage.classList.remove('furnace');
  if(!await until(()=>incoming.every(L=>!L.air),900))
    incoming.forEach(L=>{L.y=L.floorY;L.vy=0;L.air=false;});
  await sleep(PARAMS.slumpHold); /* slump / tremble holds a beat */
  fitPlank(incoming,true);
  collideGroups=[]; /* scripted settle back to the word */
  const settleFrom=incoming.map(L=>L.x),settleT0=simMs,settleW0=performance.now();
  incoming.forEach(L=>{
    L.targetRot=0;L.targetSx=1;L.targetSy=1;L.targetYOff=0;
    L.floorY=0;L.mirrorTarget=1;L.el.style.zIndex='';
  });
  while(true){
    const p=phase(settleT0,settleW0,PARAMS.settleTime);
    const e=p*p*(3-2*p);
    incoming.forEach((L,k)=>{L.x=settleFrom[k]*(1-e);L.y*=1-e;});
    if(p>=1)break;
    await sleep(16);
  }
  incoming.forEach(L=>{L.x=0;L.y=0;L.vx=0;L.vy=0;L.air=false;L.rot=0;L.targetRot=0;L.sx=1;L.sy=1;L.hookLocal=null;draw(L);});
  incoming[0].layer.style.zIndex=3;
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  busy=false;ff=false;readParams();
  if(deferred.size){ /* queued layout changes land now, marks clear */
    clearDeferred();renderStatic();
  }else renderDots();
  /* queued ultra/preset edits land now that the stage is at rest */
  if(pendingUltra!==null){const v=pendingUltra;pendingUltra=null;setUltra(v);}
  else if(pendingPreset){const n=pendingPreset;pendingPreset=null;applyPreset(n);}
}
/* --- grouped parameter controls with tap-tooltips -----------------------
   Built from DEFS so controls, data-* attributes and tooltips can never
   drift apart. Tap a parameter name for its tooltip (what it does,
   range, default); tap elsewhere or the x to dismiss. */
function buildParams(){
  const host=document.querySelector('.params');
  if(!host)return;
  const controls={}; /* key -> {d,inp,wrap,out,resetBtn} */
  const groupMeta={}; /* group -> {det,sum} */
  /* numeric tolerance is half a step: defaults lie on the step grid
     (see DEFS invariant), but an off-grid data-* value snaps in the
     range input and must not read as 'modified' */
  const isModified=(d,inp)=>inp.type==='checkbox'?inp.checked!==!!d[6]
    :d[3]===null?String(inp.value)!==String(d[6])
    :Math.abs(parseFloat(inp.value)-d[6])>(d[5]||0)/2+1e-9;
  const refreshModified=k=>{
    const c=controls[k];if(!c)return;
    const m=isModified(c.d,c.inp);
    c.wrap.classList.toggle('modified',m);
    c.resetBtn.hidden=!m;
    const g=c.d[0],meta=groupMeta[g];
    if(meta){
      const n=DEFS.filter(x=>x[0]===g&&controls[x[1]]
        &&isModified(x,controls[x[1]].inp)).length;
      meta.sum.textContent=g+(n?' · '+n+' modified':'');
    }
  };
  const setParam=(k,v)=>{ /* manual tweak above supers+actions */
    if(k==='whimsy'){setSuper('whimsy',+v);return;}
    ULTRA=null;ACTIVE_PRESET=null;OVERRIDE=null;MANUAL[k]=v;recomputeParams();
  };
  const tip=document.createElement('div');
  tip.className='tip';tip.id='param-tip';tip.setAttribute('role','tooltip');tip.hidden=true;
  document.body.appendChild(tip);
  let tipFor=null; /* the name button the tooltip is open for */
  const hideTip=()=>{tip.hidden=true;
    if(tipFor)tipFor.setAttribute('aria-expanded','false');tipFor=null;};
  document.addEventListener('click',e=>{
    if(!tip.hidden&&!tip.contains(e.target))hideTip();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!tip.hidden){const back=tipFor;hideTip();
      if(back)back.focus();} /* keyboard: dismiss, focus returns */
  });
  const showTipFor=(btn,title,text)=>{
    if(tipFor===btn&&!tip.hidden){hideTip();return;}
    if(tipFor&&tipFor!==btn)tipFor.setAttribute('aria-expanded','false');
    tipFor=btn;btn.setAttribute('aria-expanded','true');
    tip.innerHTML='';
    const b=document.createElement('b');b.textContent=title;
    const x=document.createElement('button');
    x.type='button';x.className='tipx';x.textContent='✕';
    x.setAttribute('aria-label','Close tooltip');
    x.addEventListener('click',hideTip);
    const p=document.createElement('p');p.textContent=text;
    tip.appendChild(x);tip.appendChild(b);tip.appendChild(p);
    tip.hidden=false;
  };
  const mkModule=(title,open)=>{
    const det=document.createElement('details');
    det.className='pgroup module';if(open)det.open=true;
    const sum=document.createElement('summary');sum.textContent=title;
    det.appendChild(sum);host.appendChild(det);
    return{det,sum};
  };
  const mkNote=(det,text)=>{
    const p=document.createElement('p');p.className='module-note';
    p.textContent=text;det.appendChild(p);return p;
  };
  /* presets FIRST, above every module: they are the main way in,
     and burying them under four expanded modules (past the frame
     height cap) made them unreachable */
  const presetRow=document.createElement('div');presetRow.className='presets presets-first';
  const presetLabel=document.createElement('span');presetLabel.textContent='Presets';
  presetRow.appendChild(presetLabel);
  const presetBtns={};
  for(const name of Object.keys(PRESETS)){
    const b=document.createElement('button');
    b.type='button';b.textContent=name+' ⚡'+PRESETS[name].ultra;
    b.title='Preset: ultra '+PRESETS[name].ultra+' plus nested supers, checklist and pacing/hook sub-parameters';
    b.setAttribute('aria-label','Apply preset '+name+' (ultra '+PRESETS[name].ultra+', nested supers, checklist and sub-parameters)');
    b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>applyPreset(name));
    presetBtns[name]=b;
    presetRow.appendChild(b);
  }
  host.appendChild(presetRow);
  /* 0 — ultra module: one parameter, nothing -> maxed everything */
  const ultMod=mkModule('Ultra — everything, nothing to insanely broken',true);
  mkNote(ultMod.det,'One parameter does everything, on a 0–100 scale. 0 = nothing: every expressive sub-parameter at its minimum, every action off. 25 = Barely Alive. 65 = the default — reasonable, slightly excessive, physically consistent (whimsy 38, tempo 52, violence 53, weight 53, squish 54, chaos 44, scale 52, hook menace 55, dread 46, production 54). 100 = insanely broken: every expressive sub-parameter at its maximum, every action on. In between it drives all ten super parameters and the action checklist along a physically-coupled curve (violence and weight rise together so harder hits land on heavier, softer bodies; chaos lags whimsy; tempo never craters or maxes), blending to the literal minima below ~14 and maxima above ~91. Clock, timing, speed and font parameters never blend to their extremes, so every ultra value stays playable — sequences complete and titles fit at 0 and 100 alike. Every preset above carries an ultra value plus nested supers, checklist and pacing/hook sub-parameters; applying one keeps ultra at the preset number with its nested profile on top, and moving this slider re-derives everything from the curve. Editing anything below ultra (super, action, override, sub-parameter) releases it to custom; editing ultra resets manual tweaks and the override first. Editing ultra or a preset mid-sequence queues it for when the sequence ends (and fast-forwards).');
  const ultWrap=document.createElement('div');ultWrap.className='param wide ultra';
  const ultHead=document.createElement('div');ultHead.className='phead';
  const ultName=document.createElement('span');ultName.className='ov-name';
  ultName.textContent='nothing ← ULTRA → insanely broken maxed everything';
  ultHead.appendChild(ultName);
  const ultOut=document.createElement('output');ultHead.appendChild(ultOut);
  ultWrap.appendChild(ultHead);
  const ultInp=document.createElement('input');ultInp.type='range';
  ultInp.min=0;ultInp.max=ULTRA_MAX;ultInp.step=1;ultInp.value=ULTRA===null?ULTRA_DEFAULT:ULTRA;
  ultInp.setAttribute('aria-label','Ultra parameter: everything from nothing to insanely broken maxed everything');
  const ultDl=document.createElement('datalist');ultDl.id='ultra-notches';
  for(const v of[0,25,44,65,82,94,100]){
    const o=document.createElement('option');o.value=v;ultDl.appendChild(o);
  }
  ultWrap.appendChild(ultDl);ultInp.setAttribute('list','ultra-notches');
  ultInp.addEventListener('input',()=>setUltra(+ultInp.value));
  ultWrap.appendChild(ultInp);
  const ultBtns=document.createElement('div');ultBtns.className='presets';
  for(const [label,val] of[['Nothing (0)',0],
      ['Barely Alive (25)',25],
      ['Slightly Excessive default (65)',ULTRA_DEFAULT],
      ['Hook Horror (82)',82],
      ['Hyper Hook Horror (94)',94],
      ['Insanely Broken (100)',ULTRA_MAX]]){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.setAttribute('aria-label','Set ultra to '+val+' — '+label);
    b.addEventListener('click',()=>{
      if(val===82)applyPreset('Hook Horror');
      else if(val===94)applyPreset('Hyper Hook Horror');
      else setUltra(val);
    });
    ultBtns.appendChild(b);
  }
  ultWrap.appendChild(ultBtns);
  ultMod.det.appendChild(ultWrap);
  /* 1 — action checklist module */
  const actMod=mkModule('Actions — letter checklist',true);
  mkNote(actMod.det,'Every distinct action the letters, hook and pusher can do. Untick to remove it (its parameters are forced off); tick to enable it. Whimsy and high hook menace / dread / chaos enable more actions automatically.');
  const actBtns=document.createElement('div');actBtns.className='presets';
  const actChecks={};
  const bulkActions=mode=>{
    ULTRA=null;ACTIVE_PRESET=null;OVERRIDE=null;
    for(const a of ACTIONS){
      ACT[a[0]]=mode==='all'?true:mode==='none'?false:!!a[3];
    }
    if(mode==='defaults')syncManagedActions();
    if(mode==='all')for(const a of ACTIONS)writeActionFloors(a);
    recomputeParams();
  };
  for(const [label,mode] of[['All actions on','all'],['Default actions','defaults'],['All actions off','none']]){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.setAttribute('aria-label',label);
    b.addEventListener('click',()=>bulkActions(mode));
    actBtns.appendChild(b);
  }
  actMod.det.appendChild(actBtns);
  const phases=[];for(const a of ACTIONS)if(!phases.includes(a[2]))phases.push(a[2]);
  for(const phase of phases){
    const h=document.createElement('p');h.className='phase-name';
    h.textContent=phase;actMod.det.appendChild(h);
    const grid=document.createElement('div');grid.className='actgrid';
    for(const a of ACTIONS.filter(x=>x[2]===phase)){
      const lab=document.createElement('label');lab.className='act';
      lab.title=a[7]+(a[4]!==null?' Enabled by whimsy '+a[4]+'.':'');
      const cb=document.createElement('input');cb.type='checkbox';
      cb.checked=!!ACT[a[0]];cb.setAttribute('aria-label',a[1]);
      cb.dataset.action=a[0];
      cb.addEventListener('change',()=>setAction(a[0],cb.checked));
      const span=document.createElement('span');span.textContent=a[1];
      lab.appendChild(cb);lab.appendChild(span);grid.appendChild(lab);
      actChecks[a[0]]=cb;
    }
    actMod.det.appendChild(grid);
  }
  /* 2 — super parameters module: whimsy + nine others */
  const supMod=mkModule('Super parameters — whimsy + 9',true);
  mkNote(supMod.det,'Between them these ten control all '+DEFS.length+' sub-parameters by their relationships, plus the checklist toggles above. Editing a super first resets the override and any manual sub-parameter tweaks back to the super results, then applies. Neutral: whimsy 0, the rest 50 = every default.');
  const supGrid=document.createElement('div');supGrid.className='pgrid';
  supMod.det.appendChild(supGrid);
  const supControls={};
  for(const s of SUPER_DEFS){
    const wrap=document.createElement('div');wrap.className='param super';
    wrap.dataset.super=s[0];
    const head=document.createElement('div');head.className='phead';
    const name=document.createElement('button');
    name.type='button';name.className='pname';name.textContent=s[1];
    name.setAttribute('aria-label',s[1]+' super parameter — what does this do?');
    name.setAttribute('aria-expanded','false');
    name.setAttribute('aria-controls','param-tip');
    name.addEventListener('click',e=>{e.stopPropagation();
      showTipFor(name,s[1]+' (super parameter)',s[3]+' Neutral '+s[2]+'.');});
    head.appendChild(name);
    const out=document.createElement('output');head.appendChild(out);
    wrap.appendChild(head);
    const inp=document.createElement('input');inp.type='range';
    inp.min=0;inp.max=100;inp.step=1;inp.value=SUPER_STATE[s[0]];
    inp.setAttribute('aria-label',s[1]+' super parameter');
    if(s[0]==='whimsy'){
      const dl=document.createElement('datalist');dl.id='super-whimsy-notches';
      for(const v of[0,20,40,60,80,100]){
        const o=document.createElement('option');o.value=v;dl.appendChild(o);
      }
      wrap.appendChild(dl);inp.setAttribute('list','super-whimsy-notches');
    }
    inp.addEventListener('input',()=>setSuper(s[0],+inp.value));
    wrap.appendChild(inp);supGrid.appendChild(wrap);
    supControls[s[0]]={inp,out};
  }
  /* 3 — everything override module */
  const ovMod=mkModule('Override — every parameter, lowest to highest',true);
  mkNote(ovMod.det,'One slider overrides every parameter with its position between its lowest and highest value (colours sweep black to white, ink inverted so titles stay readable). Editing any super parameter, preset, action or sub-parameter first resets this override back to the super results, then applies the edit.');
  const ovWrap=document.createElement('div');ovWrap.className='param wide override';
  const ovHead=document.createElement('div');ovHead.className='phead';
  const ovName=document.createElement('span');ovName.className='ov-name';
  ovName.textContent='lowest ← everything → highest';
  ovHead.appendChild(ovName);
  const ovOut=document.createElement('output');ovHead.appendChild(ovOut);
  ovWrap.appendChild(ovHead);
  const ovInp=document.createElement('input');ovInp.type='range';
  ovInp.min=0;ovInp.max=100;ovInp.step=1;ovInp.value=50;
  ovInp.setAttribute('aria-label','Override every parameter between lowest and highest value');
  ovInp.addEventListener('input',()=>setOverride(+ovInp.value));
  ovWrap.appendChild(ovInp);
  const ovBtns=document.createElement('div');ovBtns.className='presets';
  const ovRelease=document.createElement('button');ovRelease.type='button';
  ovRelease.textContent='Release override (back to super results)';
  ovRelease.setAttribute('aria-label','Release override, back to super parameter results');
  ovRelease.addEventListener('click',()=>setOverride(null));
  ovBtns.appendChild(ovRelease);
  const hitBtn=document.createElement('button');hitBtn.type='button';
  hitBtn.textContent='Show glyph hitboxes';
  hitBtn.setAttribute('aria-label','Show glyph-shape hitboxes');
  hitBtn.setAttribute('aria-pressed','false');
  hitBtn.addEventListener('click',()=>{
    showHitboxes=!showHitboxes;
    hitBtn.setAttribute('aria-pressed',String(showHitboxes));
    hitBtn.textContent=showHitboxes?'Hide glyph hitboxes':'Show glyph hitboxes';
    const cv=stage.querySelector('.hitbox-canvas');
    if(cv)cv.style.display=showHitboxes?'block':'none';
  });
  ovBtns.appendChild(hitBtn);
  ovWrap.appendChild(ovBtns);
  const autoDelay=document.createElement('p');
  autoDelay.className='module-note auto-delay';autoDelay.setAttribute('aria-live','polite');
  ovWrap.appendChild(autoDelay);
  ovMod.det.appendChild(ovWrap);
  /* keep every module + sub-parameter control in sync with PARAMS */
  syncControlsUI=()=>{
    ultMod.sum.textContent='Ultra — everything, nothing to insanely broken · '
      +(pendingUltra!==null?pendingUltra+' queued'
        :ULTRA===null?'custom (released)':ULTRA);
    ultOut.textContent=pendingUltra!==null
        ?pendingUltra+' — queued, applies when the sequence ends'
      :pendingPreset?pendingPreset+' preset queued — applies when the sequence ends'
      :ULTRA===null?'custom — released by a below-ultra edit'
      :ACTIVE_PRESET?ULTRA+' — '+ACTIVE_PRESET+' preset (ultra + nested supers/checklist/sub-parameters)'
      :ULTRA===0?'0 — absolute nothing (every expressive minimum, no actions)'
      :ULTRA<14?ULTRA+' — near-nothing, blending to every expressive minimum'
      :ULTRA<25?ULTRA+' — below barely alive'
      :ULTRA===25?'25 — barely alive'
      :ULTRA<ULTRA_DEFAULT?ULTRA+' — warming up'
      :ULTRA===ULTRA_DEFAULT?ULTRA+' — default: reasonable, slightly excessive'
      :ULTRA<=91?ULTRA+' — excessive, still physically consistent'
      :ULTRA<ULTRA_MAX?ULTRA+' — broken zone, blending to every expressive maximum'
      :'100 — insanely broken, everything expressive maxed, every action on';
    if(pendingUltra!==null)ultInp.value=pendingUltra;
    else if(ULTRA!==null)ultInp.value=ULTRA;
    ultWrap.classList.toggle('ultra-on',ULTRA!==null||pendingUltra!==null);
    for(const name of Object.keys(presetBtns)){
      const active=pendingPreset===name||ACTIVE_PRESET===name;
      presetBtns[name].setAttribute('aria-pressed',String(!!active));
    }
    const onCount=ACTIONS.filter(a=>ACT[a[0]]).length;
    actMod.sum.textContent='Actions — letter checklist · '+onCount+'/'+ACTIONS.length+' on';
    for(const a of ACTIONS)if(actChecks[a[0]])actChecks[a[0]].checked=!!ACT[a[0]];
    for(const s of SUPER_DEFS){
      const c=supControls[s[0]];if(!c)continue;
      c.inp.value=SUPER_STATE[s[0]];c.out.textContent=SUPER_STATE[s[0]];
    }
    ovOut.textContent=OVERRIDE===null?'off — super results rule':OVERRIDE+'% of lowest→highest';
    ovRelease.disabled=OVERRIDE===null;
    ovWrap.classList.toggle('override-on',OVERRIDE!==null);
    if(OVERRIDE!==null)ovInp.value=OVERRIDE;
    try{
      const est=lastIncoming||estimateIncomingDelay(Math.max(1,Math.round(PARAMS.yellCount)));
      autoDelay.textContent='Auto push-in timing: new letters pushed after ~'+est.effective
        +'ms from the first yell (old letters stay ~'+est.toDrag+'ms to hook drag; '
        +est.overlap+'ms comedic overlap). Longer stays push the delay out automatically.';
    }catch(e){}
    for(const d of DEFS){
      const c=controls[d[1]];if(!c)continue;
      const v=PARAMS[d[1]];
      if(c.inp.type==='checkbox')c.inp.checked=!!v;
      else if(!(d[1]==='titles'&&document.activeElement===c.inp))c.inp.value=v;
      if(c.inp.type==='checkbox')c.out.textContent=c.inp.checked?'on':'off';
      else if(d[1]==='titles')c.out.textContent=c.wrap.classList.contains('deferred')?'queued':'';
      else if(c.fmtOut)c.fmtOut();
      refreshModified(d[1]);
    }
  };
  const tools=document.createElement('div');tools.className='ptools';
  const search=document.createElement('input');
  search.type='search';search.placeholder='Search sub-parameters by name…';
  search.setAttribute('aria-label','Search sub-parameters by name');
  tools.appendChild(search);
  const searchCount=document.createElement('span');
  searchCount.className='psearch-count';searchCount.setAttribute('aria-live','polite');
  tools.appendChild(searchCount);
  host.appendChild(tools);
  let savedOpen=null;
  search.addEventListener('input',()=>{
    const q=search.value.trim().toLowerCase();
    if(q&&!savedOpen){
      savedOpen={};
      for(const g of Object.keys(groupMeta))savedOpen[g]=groupMeta[g].det.open;
    }
    let shown=0;
    for(const g of Object.keys(groupMeta)){
      let any=false;
      for(const d of DEFS.filter(x=>x[0]===g)){
        const c=controls[d[1]];if(!c)continue;
        const match=!q||d[2].toLowerCase().includes(q)
          ||d[1].toLowerCase().includes(q)||g.toLowerCase().includes(q);
        c.wrap.hidden=!match;
        if(match){any=true;shown++;}
      }
      groupMeta[g].det.hidden=!any;
      if(q&&any)groupMeta[g].det.open=true;
      if(!q&&savedOpen)groupMeta[g].det.open=!!savedOpen[g];
    }
    if(!q)savedOpen=null;
    searchCount.textContent=q?shown+' match'+(shown===1?'':'es'):'';
  });
  search.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&search.value){search.value='';
      search.dispatchEvent(new Event('input',{bubbles:true}));}
  });
  const groups=[];
  for(const d of DEFS)if(!groups.includes(d[0]))groups.push(d[0]);
  for(const g of groups){
    const det=document.createElement('details');
    det.className='pgroup';
    if(g==='Choreography')det.open=true;
    const sum=document.createElement('summary');
    sum.textContent=g;
    det.appendChild(sum);
    groupMeta[g]={det,sum};
    const gtools=document.createElement('div');gtools.className='pgroup-tools';
    const resetGroup=document.createElement('button');
    resetGroup.type='button';resetGroup.textContent='Reset '+g;
    resetGroup.setAttribute('aria-label','Reset all '+g+' parameters to super parameter results');
    resetGroup.addEventListener('click',()=>{
      ULTRA=null;ACTIVE_PRESET=null;OVERRIDE=null;
      for(const d of DEFS.filter(x=>x[0]===g)){delete MANUAL[d[1]];AUTO_FLOORS.delete(d[1]);}
      recomputeParams(); /* back to super results for this group */
    });
    gtools.appendChild(resetGroup);
    det.appendChild(gtools);
    const grid=document.createElement('div');
    grid.className='pgrid';
    det.appendChild(grid);
    for(const d of DEFS.filter(x=>x[0]===g)){
      const k=d[1];
      const wrap=document.createElement('div');
      wrap.className='param'+((k==='titles'||k==='dotStyle')?' wide':'');
      wrap.dataset.param=k;
      const head=document.createElement('div');head.className='phead';
      const name=document.createElement('button');
      name.type='button';name.className='pname';name.textContent=d[2];
      name.setAttribute('aria-label',d[2]+' — what does this do?');
      name.setAttribute('aria-expanded','false');
      name.setAttribute('aria-controls','param-tip');
      name.addEventListener('click',e=>{
        e.stopPropagation();
        if(tipFor===name&&!tip.hidden){hideTip();return;} /* tap again: close */
        if(tipFor&&tipFor!==name)tipFor.setAttribute('aria-expanded','false');
        tipFor=name;name.setAttribute('aria-expanded','true');
        const range=d[3]===null?'':' Range '+d[3]+'–'+d[4]+(d[7]?' '+d[7]:'')+'.';
        tip.innerHTML='';
        const b=document.createElement('b');b.textContent=d[2];
        const x=document.createElement('button');
        x.type='button';x.className='tipx';x.textContent='✕';
        x.setAttribute('aria-label','Close tooltip');
        x.addEventListener('click',hideTip);
        const p=document.createElement('p');
        p.textContent=d[8]+range+' Default '+d[6]+(d[7]?' '+d[7]:'')+'.';
        tip.appendChild(x);tip.appendChild(b);tip.appendChild(p);
        tip.hidden=false;
      });
      head.appendChild(name);
      const out=document.createElement('output');
      head.appendChild(out);
      const resetBtn=document.createElement('button');
      resetBtn.type='button';resetBtn.className='preset-reset';
      resetBtn.textContent='↺';resetBtn.hidden=true;
      resetBtn.setAttribute('aria-label','Reset '+d[2]+' to super parameter result');
      resetBtn.title='Reset to super result';
      resetBtn.addEventListener('click',()=>{
        ULTRA=null;ACTIVE_PRESET=null;OVERRIDE=null;delete MANUAL[k];AUTO_FLOORS.delete(k);recomputeParams();
      });
      head.appendChild(resetBtn);
      wrap.appendChild(head);
      let inp;
      if(k==='titles'){
        inp=document.createElement('input');inp.type='text';
        inp.value=PARAMS.titles;inp.setAttribute('aria-label','page titles, comma separated');
        out.textContent='';
      }else if(k==='dotStyle'){
        inp=document.createElement('select');
        for(const v of ['dots','bars','numbers','none']){
          const o=document.createElement('option');o.value=v;o.textContent=v;
          if(PARAMS.dotStyle===v)o.selected=true;
          inp.appendChild(o);
        }
        inp.setAttribute('aria-label','dot style');
      }else if(d[3]===null&&k.indexOf('Color')>0){
        inp=document.createElement('input');inp.type='color';
        inp.value=PARAMS[k];inp.setAttribute('aria-label',d[2]);
        out.textContent=PARAMS[k];
      }else if(d[3]===null){ /* visibility toggle */
        inp=document.createElement('input');inp.type='checkbox';
        inp.checked=!!PARAMS[k];inp.setAttribute('aria-label',d[2]);
        out.textContent=inp.checked?'on':'off';
      }else{
        inp=document.createElement('input');inp.type='range';
        inp.min=d[3];inp.max=d[4];inp.step=d[5];inp.value=PARAMS[k];
        inp.setAttribute('aria-label',d[2]);
        if(k==='whimsy'){
          const dl=document.createElement('datalist');dl.id='whimsy-notches';
          for(const v of [0,20,40,60,80,100]){
            const o=document.createElement('option');o.value=v;dl.appendChild(o);
          }
          wrap.appendChild(dl);inp.setAttribute('list','whimsy-notches');
        }
        out.textContent=PARAMS[k]+(d[7]?' '+d[7]:'');
      }
      inp.dataset.param=k;
      controls[k]={d,inp,wrap,out,resetBtn};
      const fmtOut=()=>{out.textContent=((k==='fontSize'&&+inp.value===0)?'auto':inp.value+(d[7]?' '+d[7]:''))
        +(wrap.classList.contains('deferred')?' · queued':'');};
      controls[k].fmtOut=fmtOut;
      if(k==='fontSize')fmtOut();
      inp.addEventListener('input',()=>{
        if(k==='fontSize'){const v=+inp.value; /* 1-13px is useless: snap to auto or 14 */
          if(v>0&&v<14)inp.value=v<7?0:14;}
        const v=inp.type==='checkbox'?(inp.checked?1:0)
          :d[3]===null?inp.value:parseFloat(inp.value);
        if(k==='whimsy'){setSuper('whimsy',+v);return;}
        /* manual tweak: releases ultra + override first, then
           applies above the super + checklist results */
        ULTRA=null;ACTIVE_PRESET=null;OVERRIDE=null;MANUAL[k]=v;
        if(busy&&DEFERRED_KEYS.has(k)){deferred.add(k);wrap.classList.add('deferred');}
        recomputeParams();
      });
      inp.addEventListener('change',()=>{
        if(k==='titles'){
          const parsed=inp.value.split(',').map(x=>x.trim()).filter(Boolean);
          if(!parsed.length){inp.value=PAGES.join(', ');MANUAL.titles=inp.value;recomputeParams();}
          else if(!busy)renderStatic();
        }
      });
      wrap.appendChild(inp);
      grid.appendChild(wrap);
    }
    host.appendChild(det);
  }
  if(syncControlsUI)syncControlsUI();
  /* report height so an embedding page can size the frame to fit */
  const report=()=>{
    try{parent.postMessage({type:'vibed-demo-height',
      h:Math.ceil(document.body.scrollHeight)},'*');}catch(e){}
  };
  if(window.ResizeObserver)new ResizeObserver(report).observe(document.body);
  host.addEventListener('toggle',report,true);
  report();
}
/* Default load is ultra 65 (reasonable, slightly excessive,
   physically consistent); data-ultra="N" (0..100) picks another.
   Embedder data-* values that differ from factory defaults become
   manual tweaks and release ultra (custom); data-whimsy without
   data-ultra seeds the whimsy super the same way. */
let ultraSeed=ULTRA_DEFAULT,ultraCustom=false;
if(root.dataset.ultra!==undefined){
  const n=parseFloat(root.dataset.ultra);
  if(!isNaN(n))ultraSeed=clamp(Math.round(n),0,ULTRA_MAX);
}
for(const d of DEFS){
  const raw=root.dataset[d[1]];if(raw===undefined)continue;
  if(d[1]==='whimsy'){
    if(root.dataset.ultra===undefined){
      SUPER_STATE.whimsy=clamp(Math.round(parseFloat(raw)||0),0,100);
      ultraCustom=true;
    }
    continue;
  }
  const v=d[3]===null?(d[1].indexOf('show')===0?(raw==='0'?0:1):raw):parseFloat(raw);
  if(String(v)!==String(d[6])){MANUAL[d[1]]=v;ultraCustom=true;}
}
if(ultraCustom){ULTRA=null;ACTIVE_PRESET=null;syncManagedActions();}
else setUltra(ultraSeed);
readParams();recomputeParams();renderStatic();buildParams();
controlsReady=true;if(syncControlsUI)syncControlsUI();
/* verification / embedding hook: inspect and drive the modules */
window.__vibed={PARAMS,DEFS,ACTIONS,SUPER_DEFS,SUPER_STATE,ACT,MANUAL,PRESETS,
  ULTRA_DEFAULT,ULTRA_MAX,ULTRA_CURVES,ultraEffective,ultraSuperValue,ultraActionThreshold,
  get ULTRA(){return ULTRA;},get ACTIVE_PRESET(){return ACTIVE_PRESET;},
  get OVERRIDE(){return OVERRIDE;},get lastIncoming(){return lastIncoming;},
  setSuper,setAction,setOverride,setUltra,applyPreset,recomputeParams,
  estimateIncomingDelay,glyphSlices,letterSliceBoxes,shapeOverlap,
  snapshot:()=>Object.assign({},PARAMS),go:()=>go(1),goPrev:()=>go(-1),
  get busy(){return busy;},get state(){return stage.dataset.state;},
  get letters(){return letters;},get oldGroup(){return oldGroup;},get dragStarted(){return dragStarted;}};
requestAnimationFrame(t=>{lastT=t;physics(t);});
let resizeT=0;
addEventListener('resize',()=>{clearTimeout(resizeT);
  resizeT=setTimeout(()=>{if(!busy){fitFontPx=null;readParams();renderStatic();}},180);});
prevBtn.onclick=()=>go(-1);
nextBtn.onclick=()=>go(1);
/* ArrowLeft/ArrowRight cycle from anywhere except text entry, where
   they must keep moving the caret. Sliders keep their own arrows. */
document.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  const t=e.target;
  if(t&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA'
      ||t.isContentEditable))return;
  e.preventDefault();
  go(e.key==='ArrowLeft'?-1:1);
});

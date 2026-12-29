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
   286 parameters (content, stage, choreography, timing, physics, hook,
   furnace, visibility, slapstick mechanics, advanced) are data-* attributes
   on the root; the demo builds grouped
   collapsible controls with tap-tooltips from the same definitions.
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
    reachable/restorable from its slider. Audited all 286
    (2026-12-29): hookGripHeight max 70 (step 2 from -25 topped out
    at 69) and scoopSpacing max 1.5 (step .02 from .25 topped out at
    1.49) were unreachable, and 14 further defaults sat off-lattice
    (reset snapped instead of restoring); steps refined, ranges and
    defaults unchanged. */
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
 ['Stage','rowOffset','row offset',25,120,1,62,'px','Letter row distance from the stage bottom at default height.'],
 ['Stage','rowSlope','row slope',0,1.1,0.01,0.35,'','How much the letter row lowers as stage height grows.'],
 ['Choreography','speed','speed',.35,2,.05,.85,'x','Overall sequence speed.'],
 ['Choreography','speedup','click speedup',1,4,.25,2.5,'x','Clicking an arrow mid-sequence multiplies speed by this. No lockout.'],
 ['Choreography','whimsy','whimsy',0,100,20,0,'','Notches 0/20/40/60/80/100, each adding a mechanic: 20 false start + extra peer-downs, 40 double-take + domino ripple, 60 pop-out + backwards letter, 80 struggle + heel-dig shuffle, 100 furnace flare + escape attempt. Default 0.'],
 ['Choreography','yellGap','yell gap',200,2000,50,800,'ms','Delay between the three yells.'],
 ['Choreography','yellSize','! size',10,36,1,20,'px','Size of the plain ! above the leader. No circle, ever.'],
 ['Choreography','yellSaturation','! saturation',0,100,5,45,'%','Colour saturation of the !; it pulses saturation + brightness once per yell.'],
 ['Choreography','peerChance','peer chance',0,1,.05,.45,'','Chance a letter peers down before stepping off. 0 = nobody peers, at any whimsy (whimsy 20 keeps the false start).'],
 ['Choreography','bumbleSpeed','bumble speed',40,130,1,61,'px/s','Leader walking speed. Followers start faster and gain.'],
 ['Choreography','followerGain','follower gain',.55,2.2,.05,1,'x','How hard followers accelerate into the pileup.'],
 ['Choreography','stopMargin','pileup stop',40,100,2,84,'px','How far from the exit edge the leader stops, so the pileup stays on-screen and the hook is needed. Capped on narrow stages so the leader can still step off the platform.'],
 ['Choreography','incomingDelay','incoming delay',0,4000,100,1200,'ms','Wait before the next title starts being pushed in. 0 = during the yelling, as before.'],
 ['Choreography','incomingSquish','incoming squish',.4,1,.01,.72,'×','How squished incoming letters are while pushed. Lower = more compressed, springs back on arrival.'],
 ['Choreography','incomingBounce','incoming bounce',0,.05,.001,.011,'','Stick-slip skid while pushed in. 0 = smooth glide, higher = juddering bounce.'],
 ['Choreography','tPusherSpeed','T pusher speed',.45,2.5,.05,1,'x','How fast the T pusher shoves the next title in.'],
 ['Choreography','yellCount','yells',1,6,1,3,'','How many times the leader yells. Each yell sends the next wave of followers running.'],
 ['Choreography','yellLeanGain','yell lean',0,2,0.05,1,'x','How far the leader leans back and in while yelling.'],
 ['Choreography','yellStretchGain','yell stretch',0,2.5,0.05,1,'x','Squash-and-stretch of the leader while yelling.'],
 ['Choreography','yellJumpGain','yell jump',0,2.5,0.05,1,'x','How high the others jump at each yell.'],
 ['Choreography','yellStaggerGain','yell stagger',0,3,0.05,1,'x','Stagger between letters jumping at a yell.'],
 ['Choreography','waveStaggerGain','wave stagger',0,3,0.05,1,'x','Stagger between followers setting off in each wave.'],
 ['Choreography','yellGapJitterGain','yell gap jitter',0,3,0.05,1,'x','Random variation in the gap between yells. 0 = metronome.'],
 ['Choreography','yellPulseGain','! pulse',0,2.5,0.05,1,'x','How hard the ! pulses in scale, saturation and brightness.'],
 ['Choreography','yellOffset','! offset',0,40,1,12,'px','Horizontal offset of the ! from the leader head.'],
 ['Choreography','peerTiltGain','peer tilt',0,2,0.05,1,'x','How far letters lean when peering down before stepping off.'],
 ['Choreography','peerHoldGain','peer hold',0,3,0.05,1,'x','How long letters peer down before stepping off.'],
 ['Choreography','approachSpeedFactor','approach speed',0,1,0.02,0.38,'x stage','Leader speed walking to the platform edge, as a fraction of stage width.'],
 ['Choreography','approachMinSpeed','approach min',20,240,5,90,'px/s','Minimum leader approach speed.'],
 ['Choreography','approachMaxSpeed','approach max',60,420,5,190,'px/s','Maximum leader approach speed.'],
 ['Choreography','approachAccel','approach accel',60,1400,10,420,'px/s2','Leader acceleration walking to the platform edge.'],
 ['Choreography','stepOffGain','step-off push',0,2.5,0.05,1,'x','Horizontal push as letters step off the platform.'],
 ['Choreography','bumbleApproach','bumble approach',0.1,1.8,0.02,0.62,'','How eagerly the leader homes in on its stop point. Low = long slow creep.'],
 ['Choreography','bumbleTopSpeed','bumble top speed',50,420,2,168,'px/s','Leader top speed while bumbling to the stop point.'],
 ['Choreography','bumbleAccel','bumble accel',30,800,10,170,'px/s2','Leader acceleration while bumbling.'],
 ['Choreography','bumbleStopJitter','stop jitter',0,48,1,10,'px','Random variation in exactly where the leader stops.'],
 ['Choreography','bumbleJitterGain','bumble jitter',0,3,0.05,1,'x','Random variation in leader bumble speed.'],
 ['Choreography','resumeSpeedGain','resume speed',0.2,2.2,0.05,1,'x','Leader speed resuming after the yells, relative to bumble speed.'],
 ['Choreography','resumeAccel','resume accel',20,700,10,120,'px/s2','Leader acceleration resuming after the yells.'],
 ['Choreography','followerSpeedGain','follower base speed',0.3,2.6,0.05,1,'x','Follower base running speed relative to the leader bumble.'],
 ['Choreography','followerCapSpeed','follower cap',110,560,5,290,'px/s','Follower top speed charging into the pileup.'],
 ['Choreography','followerRunSpeed','follower run speed',80,480,5,235,'px/s','Follower speed running along the ground to the pileup.'],
 ['Choreography','followerAccel','follower accel',60,1000,10,300,'px/s2','Follower acceleration setting off.'],
 ['Choreography','followerFloorGain','follower floors',0,2.5,0.05,1,'x','Minimum follower speeds on narrow stages.'],
 ['Choreography','followerEdgeSpread','edge trigger spread',0,32,1,11,'px','Random variation in where followers stop at the platform edge.'],
 ['Choreography','pileupGain','pileup gain',0.1,3.6,0.05,1.35,'x','How hard followers accelerate as they close on the pileup.'],
 ['Choreography','pileupRange','pileup range',60,760,10,320,'px','Distance from the leader where followers start accelerating in.'],
 ['Choreography','jamDistanceGain','jam distance',0.4,4.5,0.05,1.7,'x','How close a follower must be to count as jammed into the pile.'],
 ['Choreography','jamSpeed','jam speed',0,320,5,80,'px/s','Below this speed a close follower counts as jammed solid.'],
 ['Choreography','crouchSquash','crouch squash',0.35,1,0.01,0.78,'x','Leader squash crouching before stepping off.'],
 ['Choreography','incomingDuration','push-in duration',900,9500,100,4200,'ms','Base time the T pusher takes to shove the next title in (before T pusher speed).'],
 ['Choreography','incomingLean','incoming lean',0,22,0.5,8.5,'deg','Heels-dug lean of incoming letters while pushed.'],
 ['Choreography','incomingBunch','incoming bunching',0,1,0.01,0.55,'','How bunched together incoming letters start offstage.'],
 ['Choreography','arrivalBunch','arrival bunching',0,0.65,0.01,0.18,'','How squished together the title still is on arrival, before settling.'],
 ['Choreography','incomingLead','push lead',0.9,1.35,0.01,1.07,'x','How far ahead of the push curve the first letters travel.'],
 ['Choreography','incomingSquashY','incoming squash Y',0.65,1,0.01,0.97,'x','Vertical squash of incoming letters while pushed.'],
 ['Choreography','incomingTrembleChance','incoming tremble chance',0,0.4,0.01,0.06,'/frame','Chance per 16ms frame an incoming letter trembles while pushed (scaled by frame interval, so the rate is frame-rate independent). 0 = never.'],
 ['Choreography','staggeredEntrance','staggered entrance',0,1,0.02,0,'','Extra per-letter stagger as the next title is pushed in: letters arrive one by one. 0 = as before.'],
 ['Choreography','pusherImpact','pusher impact',0,1,0.02,0,'','Thump when the pushed-in title arrives: squash, dust and a hop. 0 = off.'],
 ['Choreography','pusherRecoil','pusher recoil',0,1,0.02,0,'','Title bounces back against the T pusher on arrival, then settles. 0 = off.'],
 ['Choreography','teeRetractTime','T retract time',0,1600,20,420,'ms','How long the T pusher takes to retract after arrival.'],
 ['Choreography','teeRetractDist','T retract distance',0,220,5,70,'px','How far the T pusher retracts.'],
 ['Choreography','letterStubbornness','letter stubbornness',0,1,0.02,0,'','Followers dawdle before obeying a yell. 0 = instant obedience.'],
 ['Choreography','edgeAvoidance','edge avoidance',0,1,0.02,0,'','Letters shy away from the exit edge before the hook comes. 0 = off.'],
 ['Choreography','titleExitEase','title exit ease',-1,1,0.05,0,'','Easing of the hook drag exit: negative = snatch away fast, positive = slow build. 0 = as before.'],
 ['Choreography','whimsySlowdown','whimsy slowdown',0,1,0.02,0.3,'','Extra slowdown per 100 whimsy, to fit the added beats.'],
 ['Choreography','whimsyBeatGain','whimsy beat time',0,3,0.05,1,'x','Duration of whimsy beats (false start, double-take, pop-out, shuffle).'],
 ['Choreography','whimsyJumpGain','whimsy jump',0,2.5,0.05,1,'x','Jump height in whimsy beats (pop-out, domino, backwards letter, struggle, escape).'],
 ['Choreography','falseStartGain','false-start speed',0,2.5,0.05,1,'x','Leader speed backing up and re-approaching in the whimsy-20 false start.'],
 ['Choreography','dominoStagger','domino stagger',0,280,5,75,'ms','Delay between letters in the whimsy-40 domino ripple.'],
 ['Choreography','struggleChance','struggle chance',0,1,0.02,0.6,'','Chance a gripped letter jumps struggling in the scoop (whimsy 80).'],
 ['Choreography','stragglerJumpChance','straggler jump chance',0,1,0.02,0.5,'','Chance a slipped straggler jumps while cowering.'],
 ['Choreography','escapeChance','escape chance',0,1,0.02,1,'','Chance the whimsy-100 escape attempt happens mid-drag.'],
 ['Timing','titleHoldTime','title hold',0,3200,50,0,'ms','Pause after clicking before the leader sets off. 0 = straight into it.'],
 ['Timing','mirrorDelay','mirror delay',0,1300,10,190,'ms','Beat while the leader mirrors around before yelling.'],
 ['Timing','crouchTime','crouch time',0,900,10,130,'ms','Leader crouch before stepping off.'],
 ['Timing','beatHoldGain','beat holds',0,3,0.05,1,'x','Small holds after landing and after the bumble.'],
 ['Timing','yellBeatGain','yell beat time',0,3,0.05,1,'x','Lean-back and yell hold durations.'],
 ['Timing','yellFlashTime','! flash time',80,2200,20,640,'ms','How long each ! flash lasts.'],
 ['Timing','pileSettleTime','pile settle',0,3200,20,280,'ms','How long the pileup jumbles and settles before the hook comes.'],
 ['Timing','hookWaitCap','hook wait cap',0,8500,100,2600,'ms','Longest the hook waits for the incoming title before coming anyway.'],
 ['Timing','hookLowerTime','hook lower time',40,1400,10,300,'ms','Hook lowering behind the pileup.'],
 ['Timing','hookGripTime','hook grip time',40,1400,10,280,'ms','Hook squishing the pile into its scoop.'],
 ['Timing','stragglerHold','straggler hold',0,2600,20,520,'ms','Cowering pause before the hook returns for stragglers.'],
 ['Timing','postClearHold','post-clear hold',0,1100,10,130,'ms','Beat after the old title clears and the new one arrives.'],
 ['Timing','yankBackTime','yank-back time',250,3800,50,1150,'ms','Hook yank-back sweep across the new title.'],
 ['Timing','settleTime','settle time',40,1700,10,360,'ms','New title settling back to the word.'],
 ['Timing','slumpHold','slump hold',0,1400,10,260,'ms','Slump and tremble hold after the furnace glow.'],
 ['Timing','glowLeadGain','glow lead-in',0,3,0.05,1,'x','Trembling pause before the furnace glow, on top of furnace delay.'],
 ['Timing','letterRecoveryTime','letter recovery',0,3200,50,0,'ms','Letters stay squashed after a hard impact for this long. 0 = spring straight back.'],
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
 ['Physics','tremble','tremble',0,2.5,.1,1,'x','Tremble amplitude after jumps, hits and yells.'],
 ['Physics','trembleDecay','tremble decay',.6,9,.1,3.2,'/s','How fast trembling dies away.'],
 ['Physics','airDrag','air drag',0,1.5,.05,.15,'/s','Horizontal drag while airborne.'],
 ['Physics','groundBounce','ground bounce',0,.5,.01,.24,'','Bounce factor when a falling letter hits the floor hard.'],
 ['Physics','pileupThreshold','pileup threshold',8,90,1,35,'px/s','Impact speed that counts as a pileup hit (stops the leader). A jammed-solid pile also counts, so high values cannot stall the sequence.'],
 ['Physics','maxRotation','max rotation',8,55,1,42,'deg','Hard ceiling on letter tilt so glyphs stay readable in the pile.'],
 ['Physics','maxVelocity','max velocity',160,520,10,400,'px/s','Hard speed ceiling for free letters (hook-gripped letters may travel at hook speed). Stops launches and tunnelling.'],
 ['Physics','sleepThreshold','sleep threshold',0,25,1,8,'px/s','Below this speed a settled letter stops jittering and sleeps.'],
 ['Physics','impactAnticipation','impact anticipation',0,1,0.02,0,'','Followers flinch and squash just before hitting the pile. 0 = off.'],
 ['Physics','letterClumpiness','letter clumpiness',0,1,0.02,0,'','Nearby letters attract each other into a clump. 0 = off.'],
 ['Physics','recoveryWobble','recovery wobble',0,1,0.02,0,'','Extra wobble after landings and impacts. 0 = off.'],
 ['Physics','collisionPersonality','collision personality',0,1,0.02,0,'','Per-letter bounciness and friction personalities. 0 = all identical.'],
 ['Physics','pileCollapseChance','pile collapse chance',0,1,0.02,0,'','Chance the settled pile collapses outward before the hook. 0 = never.'],
 ['Physics','letterAftershock','letter aftershock',0,1,0.02,0,'','Chance of a delayed secondary flinch after a hard impact. 0 = off.'],
 ['Physics','pileDensity','pile density',-0.8,0.8,0.02,0,'','How tightly the pile packs: positive = denser, negative = looser. 0 = as before.'],
 ['Physics','impactChainGain','impact chain',0,1,0.02,0,'','Impacts propagate tremble to neighbouring letters. 0 = off.'],
 ['Physics','groundFriction','ground friction',0,22,0.5,7,'/s','How fast grounded letters skid to a stop.'],
 ['Physics','rotSpring','rotation spring',15,650,5,150,'','Spring pulling letter tilt back to target.'],
 ['Physics','rotDamping','rotation damping',1,65,1,15,'','Damping on the rotation spring.'],
 ['Physics','mirrorRate','mirror rate',1,32,0.5,9,'/s','How fast letters flip mirrored.'],
 ['Physics','slumpRate','slump rate',1,32,0.5,7,'/s','How fast slump and peer offsets ease in.'],
 ['Physics','trembleCap','tremble cap',0,16,0.5,6.5,'px','Maximum visible tremble displacement.'],
 ['Physics','trembleRotGain','tremble rotation',0,4.5,0.1,1.6,'x','Rotational part of trembling.'],
 ['Physics','gaitBaseRate','gait base rate',0,1.6,0.05,0.45,'','Walking bounce rate at a standstill crawl.'],
 ['Physics','gaitSpeedScale','gait speed scale',15,280,5,75,'px/s','Speed where walking bounce reaches full rate.'],
 ['Physics','gaitHop','gait hop height',0,13,0.25,4.25,'px','Per-letter walking hop height.'],
 ['Physics','gaitTilt','gait tilt',0,21,0.25,6.75,'deg','Per-letter walking tilt.'],
 ['Physics','gaitRateBase','gait rate',0.4,5.2,0.05,2.25,'Hz','Per-letter walking bounce frequency.'],
 ['Physics','hopOverGain','hop-over height',0,2.2,0.05,1,'x','Follower hop height over letters standing in the way.'],
 ['Physics','hopOverBoost','hop-over boost',1,3.2,0.05,1.6,'x','Speed boost while hopping over a letter.'],
 ['Physics','hopOverRange','hop-over range',0,90,2,24,'px','How early followers hop over a letter in the way.'],
 ['Physics','landingBounceThreshold','landing bounce threshold',60,560,5,235,'px/s','Fall speed where a landing bounces instead of thudding.'],
 ['Physics','landingSquashGain','landing squash',0,2.6,0.05,1,'x','Squash impulse on landing.'],
 ['Physics','bounceJitterGain','bounce jitter',0,3,0.05,1,'x','Random variation in ground bounce.'],
 ['Physics','bounceMinSpeed','bounce min speed',0,160,5,40,'px/s','Below this rebound speed the letter just lands.'],
 ['Physics','restitutionThreshold','bounce threshold',0,220,5,45,'px/s','Horizontal impact speed where collisions start bouncing.'],
 ['Physics','vertBounceThreshold','vertical bounce threshold',0,240,5,60,'px/s','Vertical impact speed where head-landings bounce.'],
 ['Physics','vertRestitutionGain','vertical bounce gain',0,2.2,0.05,1.15,'x','Extra bounciness of vertical collisions.'],
 ['Physics','frictionGainH','horizontal friction gain',0,1.6,0.02,0.72,'x','Horizontal collision friction relative to the friction param.'],
 ['Physics','hardHitThreshold','hard hit threshold',30,440,5,145,'px/s','Impact speed counted as a hard hit that can bounce a letter up.'],
 ['Physics','hardHitChance','hard hit bounce chance',0,1,0.02,0.3,'','Chance a hard hit bounces one letter up.'],
 ['Physics','hardHitJumpGain','hard hit jump',0,2.6,0.05,1,'x','Jump height from a hard hit.'],
 ['Physics','impactFxGain','impact effects',0,2.6,0.05,1,'x','Tremble and squash from impacts.'],
 ['Physics','dustGain','dust amount',0,3,0.1,1,'x','Dust puffs from impacts and landings. 0 = no dust.'],
 ['Physics','dustLifeGain','dust life',0,3,0.1,1,'x','How long dust puffs last.'],
 ['Physics','bracedMass','braced mass',0.02,1,0.02,0.16,'x','Inverse mass of the braced leader: low = immovable wall.'],
 ['Physics','standingMass','standing mass',0.15,2.2,0.05,0.8,'x','Inverse mass of standing letters relative to moving ones.'],
 ['Physics','pileupWallMargin','pileup wall margin',0,70,2,10,'px','How close to the exit edge the pileup wall sits.'],
 ['Physics','wallBounce','wall bounce',0,1,0.01,0.15,'','Speed retained bouncing off the pileup wall.'],
 ['Physics','dropVelocity','drop velocity',0,70,2,8,'px/s','Downward velocity stepping off the platform.'],
 ['Physics','liftThreshold','lift threshold',5,280,5,70,'px/s','Upward velocity where a collision lifts a letter airborne.'],
 ['Physics','hitNoteFactor','hit note factor',0,1.6,0.01,0.85,'x','Impact fraction of pileup threshold that marks letters collided.'],
 ['Hook','hookSpeed','hook speed',110,560,10,290,'px/s','How fast the hook slides in past the pileup.'],
 ['Hook','hookPullBoost','pull boost',1,2.2,.05,1.3,'x','Pull-back speed relative to entry: slightly faster by default.'],
 ['Hook','slipChance','slip chance',0,.65,.01,.14,'','Chance each letter slips the hook grip per yank, forcing another pass. At least one letter is always gripped per yank, and the last yank grips everyone.'],
 ['Hook','maxYanks','max yanks',1,4,1,3,'','Hook passes before the grip is guaranteed (2nd/3rd yank for stragglers). Slip chance only applies when this is 2 or more.'],
 ['Hook','hookSpring','hook spring',40,420,5,165,'','Capture-spring strength holding gripped letters in the scoop.'],
 ['Hook','captureRadius','capture radius',.7,1.4,.05,1,'x','Size of the hook stroke collision body.'],
 ['Hook','hookImpulse','hook impulse cap',60,380,10,290,'px/s','Max velocity the hook stroke can impart on contact (entry/yank-back use a fraction of it). Low = never wipes letters out.'],
 ['Hook','hookTelegraph','hook telegraph',0,1600,50,0,'ms','Hook peeks in overhead and looms before entering. 0 = no warning.'],
 ['Hook','hookResistance','hook resistance',0,1,0.02,0,'','Gripped letters dig in against the pull. 0 = no resistance.'],
 ['Hook','hookOvershoot','hook overshoot',0,140,5,0,'px','Hook slides this far past the pile, then backs up before lowering. 0 = stops on target.'],
 ['Hook','hookMissChance','hook miss chance',0,1,0.02,0,'','Chance the first yank misses the pile entirely and has to come back. 0 = never.'],
 ['Hook','releaseKick','release kick',0,1,0.02,0,'','Kick given to letters left on stage as the hook releases. 0 = off.'],
 ['Hook','letterCling','letter cling',0,1,0.02,0,'','Slipped letters cling toward the gripped group during the pull. 0 = off.'],
 ['Hook','hookTargetBias','hook target bias',-1,1,0.05,0,'','Where the hook aims: negative = further past the pile, positive = toward its centre. 0 = just past the leftmost.'],
 ['Hook','hookTension','hook tension',0,1,0.02,0,'','Capture spring tension: letters stretch toward the scoop. 0 = as before.'],
 ['Hook','hookOverHeight','hook over height',15,175,1,74,'px','Hook entry height above the platform.'],
 ['Hook','hookGripHeight','hook grip height',-25,70,1,16,'px','Hook curve height while gripping, above the ground line.'],
 ['Hook','hookReach','hook reach',0,90,2,16,'px','How far past the leftmost letter the hook goes.'],
 ['Hook','hookEntryEase','hook entry ease',15,450,5,110,'px','Distance over which the hook eases into its target.'],
 ['Hook','hookEntryFloor','hook entry floor',0.05,1,0.01,0.38,'x','Minimum hook entry speed fraction while easing in.'],
 ['Hook','hookEntryTilt','hook entry tilt',0,45,1,10,'deg','Hook tilt sliding in overhead.'],
 ['Hook','hookGripTilt','hook grip tilt',0,40,1,8,'deg','Hook tilt while gripping and starting the pull.'],
 ['Hook','pullTiltGain','pull tilt',0,55,1,16,'deg','Extra hook tilt by the end of the pull.'],
 ['Hook','hookPushGain','hook push',0,3.2,0.05,1,'x','How hard the hook stroke shoves letters it touches.'],
 ['Hook','entryImpulseGain','entry impulse',0,1.6,0.01,0.55,'x','Hook impulse fraction while sliding in overhead.'],
 ['Hook','lowerImpulseGain','lower impulse',0,1.6,0.02,0.7,'x','Hook impulse fraction while lowering behind the pile.'],
 ['Hook','yankImpulseGain','yank-back impulse',0,1.6,0.02,0.42,'x','Hook impulse fraction on the yank-back graze.'],
 ['Hook','slipDecay','slip decay',0,1,0.01,0.35,'x','Slip chance multiplier on the second yank.'],
 ['Hook','scoopSpacing','scoop spacing',0.25,1.5,0.01,0.82,'x','Spacing of gripped letters in the scoop, in letter widths.'],
 ['Hook','scoopCenterOffset','scoop centre offset',-50,90,2,14,'px','Scoop slot centre offset from the hook origin.'],
 ['Hook','gripSquish','grip squish',0.35,1,0.01,0.85,'x','Letter squash when gripped in the scoop.'],
 ['Hook','gripTiltSpread','grip tilt spread',0,35,1,9,'deg','Random tilt given to gripped letters.'],
 ['Hook','springRampStart','spring ramp start',0,1,0.02,0.3,'x','Capture spring strength fraction at the start of the grip.'],
 ['Hook','pullRampStart','pull ramp start',0.05,1,0.01,0.55,'x','Pull speed fraction at the start of the drag.'],
 ['Hook','pullRampTime','pull ramp time',0,1700,20,380,'ms','Time for the pull to reach full speed.'],
 ['Hook','slippedCapSpeed','slipped cap speed',0,450,10,150,'px/s','Max exit-ward speed of slipped letters during the pull.'],
 ['Hook','slippedWallMargin','slipped wall margin',0,70,2,14,'px','How close to the exit edge slipped letters may be shoved.'],
 ['Hook','slippedBounce','slipped bounce',0,1,0.01,0.15,'','Speed retained when a slipped letter hits its wall.'],
 ['Hook','captureDamping','capture damping',0,45,1,11,'','Velocity damping of the capture spring.'],
 ['Hook','captureAccelCap','capture accel cap',300,9000,100,2800,'px/s2','Maximum capture spring acceleration.'],
 ['Hook','captureLiftThreshold','capture lift threshold',40,1400,20,420,'px/s2','Upward spring pull needed to lift a gripped letter.'],
 ['Hook','hookImpulseGain','hook impulse gain',0.4,2.2,0.02,1.18,'x','Velocity imparted by hook stroke contact, before the cap.'],
 ['Hook','hookFrictionGain','hook friction gain',0,1.6,0.02,0.8,'x','Hook stroke friction relative to the friction param.'],
 ['Hook','yankBackHeight','yank-back height',0,110,2,30,'px','Hook height above the platform on the yank-back.'],
 ['Hook','yankBackTiltStart','yank-back tilt start',0,50,1,14,'deg','Hook tilt at the start of the yank-back.'],
 ['Hook','yankBackTiltGain','yank-back tilt gain',0,80,2,38,'deg','Extra hook tilt across the yank-back sweep.'],
 ['Hook','yankBackJumpGain','yank-back jump',0,2.6,0.05,1,'x','Jump height when the yank-back grazes a letter.'],
 ['Hook','clearMargin','clear margin',0,110,2,26,'px','How far offstage a letter must be to count as cleared.'],
 ['Hook','hookEntryDistance','hook entry distance',0,450,10,130,'px','How far offstage the hook starts its entry.'],
 ['Hook','pullClearDistance','pull clear distance',0,350,10,120,'px','How far past the edge the hook pulls before finishing.'],
 ['Hook','dragTrembleChance','drag tremble chance',0,0.4,0.01,0.08,'/frame','Chance per 16ms frame a dragged letter trembles (scaled by frame interval, so the rate is frame-rate independent). 0 = never.'],
 ['Hook','scoopSpeedGain','scoop speed gain',1,2.2,0.01,1.15,'x','Speed ceiling for gripped letters relative to hook pull speed.'],
 ['Hook','stragglerJumpGain','straggler jump',0,2.6,0.05,1,'x','Straggler cowering jump height.'],
 ['Furnace','furnaceBrightness','brightness',0,1.2,.05,.45,'','Incinerator glow brightness. Faint by default; 0 = no glow (letters still react to the heat).'],
 ['Furnace','furnaceDistance','distance',.12,1,.01,.45,'x stage','How far the glow reaches in from offscreen, as a fraction of stage width.'],
 ['Furnace','furnaceHue','hue',0,70,1,28,'deg','Glow hue: 0 red, 28 orange, 55 amber.'],
 ['Furnace','furnaceDelay','delay',0,1600,50,250,'ms','Pause after the yank-back before the furnace glow.'],
 ['Furnace','furnaceDuration','duration',500,2600,50,1500,'ms','How long the glow burns.'],
 ['Furnace','furnacePulse','furnace pulse',0,1,0.02,0,'','Glow throbs in pulses while burning. 0 = steady burn.'],
 ['Furnace','furnaceHeatHaze','heat haze',0,1,0.02,0,'','Letters wobble in the heat during the glow. 0 = off.'],
 ['Furnace','furnaceFlicker','flicker amount',0,3,0.05,1,'x','Furnace flicker strength. 0 = perfectly steady glow.'],
 ['Furnace','flickerBase','flicker base',0,1.6,0.02,0.68,'','Base glow level the flicker varies around.'],
 ['Furnace','darkAmount','darkness amount',0,1,0.02,0.38,'x','How much the stage darkens during the glow.'],
 ['Furnace','glowCap','glow cap',0,1.6,0.02,0.8,'','Maximum glow opacity.'],
 ['Furnace','glowTopGain','top glow gain',0,1.6,0.02,0.4,'x','Strength of the glow layer over the letters.'],
 ['Furnace','reactPoint','react point',0,1,0.02,0.36,'','Point through the glow where letters react.'],
 ['Furnace','reactChance','react chance',0,1,0.02,0.68,'','Chance a non-trembling letter jumps at the glow.'],
 ['Furnace','reactJumpGain','react jump',0,2.6,0.05,1,'x','Jump height reacting to the furnace glow.'],
 ['Furnace','slumpGain','slump amount',0,2.6,0.05,1,'x','How deep tremblers slump in the glow.'],
 ['Furnace','flarePoint','flare point',0,1,0.02,0.66,'','Point through the glow where the whimsy-100 flare hits.'],
 ['Furnace','flareChance','flare chance',0,1,0.01,0.45,'','Chance a letter jumps at the flare.'],
 ['Furnace','flareJumpGain','flare jump',0,2.6,0.05,1,'x','Jump height at the furnace flare.'],
 ['Furnace','glowRise','glow rise',0,0.9,0.02,0.3,'','Fraction of the burn spent rising to full glow.'],
 ['Furnace','glowFall','glow fall',0.1,1,0.02,0.72,'','Fraction of the burn where the glow starts dying.'],
 ['Furnace','rimOffset','rim light offset',0,14,0.5,3,'px','Orange rim light offset on letters during the glow.'],
 ['Furnace','rimBlur','rim light blur',0,16,0.5,4,'px','Orange rim light blur during the glow.'],
 ['Furnace','glowJitter','glow jitter',0,0.35,0.01,0.05,'','Random horizontal stretch jitter of the glow.'],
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
 ['Advanced','solverIterations','solver iterations',1,10,1,4,'','Collision solver passes per physics step.'],
 ['Advanced','substepRate','physics substeps',25,260,5,120,'Hz','Physics substep rate. Low = tunnelling, high = costly.'],
 ['Advanced','maxFrameTime','max frame time',8,80,1,33,'ms','Longest frame the physics will simulate in one go.'],
 ['Advanced','bodyWidthFactor','body width factor',0.22,0.52,0.01,0.44,'x','Letter collision body width relative to glyph width.'],
 ['Advanced','bodyHeightFactor','body height factor',0.22,0.52,0.01,0.46,'x','Letter collision body height relative to glyph height.'],
 ['Advanced','radiusWidthFactor','hook radius width',0.25,1,0.01,0.62,'x','Letter radius vs hook stroke, width part.'],
 ['Advanced','radiusHeightFactor','hook radius height',0.2,0.95,0.01,0.52,'x','Letter radius vs hook stroke, height part.'],
 ['Advanced','hookStrokeRadius','hook stroke radius',0,16,0.5,4.5,'px','Hook stroke collision radius.'],
 ['Advanced','spinSpread','collision spin spread',0,3,0.05,1,'x','Random spin spread from letter collisions.'],
 ['Advanced','hookSpinSpread','hook spin spread',0,3,0.05,1,'x','Random spin from hook stroke contact.'],
 ['Advanced','timeoutGain','timeout gain',0.25,3.2,0.05,1,'x','Safety timeouts on every choreography wait.'],
 ['Advanced','frameInterval','frame interval',4,55,1,16,'ms','Choreography loop tick interval.'],
 ['Advanced','scaleRef','scale reference',280,950,10,520,'px','Stage width the choreography speeds are tuned at.'],
 ['Advanced','scaleMin','scale min',0.4,1,0.01,0.75,'x','Minimum choreography speed scale on narrow stages.'],
 ['Advanced','scaleMax','scale max',1,1.9,0.01,1.3,'x','Maximum choreography speed scale on wide stages.'],
 ['Advanced','dustSpreadGain','dust spread',0,3,0.05,1,'x','Dust puff drift and spread.'],
 ['Advanced','fxRateLimit','impact fx rate limit',0,650,10,170,'ms','Minimum gap between impact squash and dust bursts per letter.'],
 ['Advanced','dustThreshold','dust threshold',40,420,10,190,'px/s','Landing speed for the bigger dust puff.'],
 ['Advanced','hookVelocityCap','hook velocity cap',400,7000,100,3200,'px/s','Cap on measured hook velocity for contact impulses.'],
 ['Advanced','hookOmegaCap','hook omega cap',2,32,1,14,'rad/s','Cap on measured hook angular velocity.'],
 ['Advanced','hookLiftThreshold','hook lift threshold',5,300,5,80,'px/s','Upward velocity where hook contact lifts a letter.'],
 ['Advanced','maxVerticalSpeed','max vertical speed',140,950,10,430,'px/s','Vertical speed cap after hook contact.'],
];
const PARAMS={};
for(const d of DEFS)PARAMS[d[1]]=d[6];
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
  'stageHeight','platformHeight','platformWidth','rowOffset','rowSlope','massVariance']);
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
  PARAMS.whimsy=clamp(Math.round(PARAMS.whimsy/20)*20,0,100);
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
    ROW=clamp(PARAMS.rowOffset+(PARAMS.stageHeight-172)*PARAMS.rowSlope,56,104);
    stage.style.height=PARAMS.stageHeight+'px';
    stage.style.fontSize=PARAMS.fontSize>0?Math.max(14,PARAMS.fontSize)+'px':'';
    stage.style.letterSpacing=PARAMS.letterSpacing+'em';
  }
  /* whimsy adds beats; a touch of slowdown on top */
  speedFactor=PARAMS.speed/(1+PARAMS.whimsySlowdown*(PARAMS.whimsy/100))*(ff?PARAMS.speedup:1);
  stage.style.setProperty('--rim-blur',PARAMS.rimBlur+'px');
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
  const wallCap=timeout*PARAMS.timeoutGain/Math.max(.05,speedFactor)*3+3000;
  while(!cond()){
    if(simMs-t0>=timeout*PARAMS.timeoutGain||performance.now()-w0>=wallCap)return cond();
    await sleep(PARAMS.frameInterval);
  }
  return true;
}
/* Phase progress 0..1 on the sim clock, wall-stall forced to 1. */
const phase=(t0,w0,dur)=>performance.now()-w0>dur/Math.max(.05,speedFactor)*3+2500
  ?1:clamp((simMs-t0)/Math.max(1,dur),0,1);
let letters=[],oldGroup=[],collideGroups=[],leaderHit=false,lastT=0,leaderRef=null,leaderBraced=false,leaderUMax=1e9,busySince=0,dragStarted=false,heatHazeOn=false;
let hookBody=null,currentPlankHalf=0; /* hookBody: swept stroke-capsule collider */
let GROUND=7; /* platform height param: barely any height by default */
let ROW=62; /* letter-row distance from stage bottom; scales with stage height */
function stageW(){return stage.clientWidth;}
function platformY(){return stage.clientHeight-ROW;}
function makeLayer(word,z){
  const layer=document.createElement('div');layer.className='layer';layer.style.zIndex=z;layer.style.paddingBottom=ROW+'px';
  layer.setAttribute('aria-hidden','true'); /* stage aria-label announces the title */
  layer.innerHTML=[...word].map(c=>'<span class="ch">'+(c===' '?'&nbsp;':esc(c))+'</span>').join('');
  stage.appendChild(layer);
  const els=[...layer.querySelectorAll('.ch')];
  const sr=stage.getBoundingClientRect();
  return els.map((el,k)=>{
    const r=el.getBoundingClientRect();
    return {el,layer,idx:k,baseCx:r.left+r.width/2-(sr.left+sr.width/2),w:r.width,h:r.height,
      x:0,y:0,yOff:0,targetYOff:0,vx:0,vy:0,rot:0,vrot:0,targetRot:0,hopY:0,
      sx:1,sy:1,vsx:0,vsy:0,targetSx:1,targetSy:1,mirror:1,mirrorTarget:1,
      floorY:0,air:false,walking:false,desired:0,cap:0,accel:160,
      mass:R(1-PARAMS.massVariance,1+PARAMS.massVariance),
      gait:R(0,6.28),gaitHz:R(PARAMS.gaitRateBase-.35,PARAMS.gaitRateBase+.35),hop:R(Math.max(0,PARAMS.gaitHop-1.25),PARAMS.gaitHop+1.25),tilt:R(Math.max(0,PARAMS.gaitTilt-1.75),PARAMS.gaitTilt+1.75),personality:R(-1,1),
      tremble:0,trembled:false,collided:false,pileHit:false,ducked:false,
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
    +'<div class="glow glowtop"></div><div class="tee" aria-hidden="true"></div><div class="yell" aria-hidden="true"></div>';
  letters=makeLayer(PAGES[i],3);oldGroup=letters;collideGroups=[];hookBody=null;fitPlank(letters);
  if(!refit&&stageW()>0&&letters.length){
    /* auto-fit: shrink the font so the LONGEST title fits the stage —
       font size / letter spacing / long titles can never clip letters */
    const wordW=Math.max(...letters.map(L=>L.baseCx+L.w/2))-Math.min(...letters.map(L=>L.baseCx-L.w/2));
    const longest=Math.max(...PAGES.map(t=>t.length));
    const estW=wordW*Math.max(1,longest/Math.max(1,PAGES[i].length));
    if(estW>stageW()-16){
      const cur=parseFloat(getComputedStyle(stage).fontSize)||20;
      stage.style.fontSize=Math.max(11,Math.floor(cur*(stageW()-16)/estW))+'px';
      renderStatic(true);return;
    }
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
function dust(L,n){
  n=Math.round(n*PARAMS.dustGain);if(n<=0)return;
  for(let k=0;k<n;k++){
    const d=document.createElement('div');d.className='dust';
    d.style.left=(wx(L)+R(-12,12)*PARAMS.dustSpreadGain)+'px';
    d.style.top=(platformY()+L.floorY-4)+'px';
    stage.appendChild(d);
    d.animate([{transform:'translate(0,0) scale(1)',opacity:.8},
      {transform:'translate('+R(-26,26)*PARAMS.dustSpreadGain+'px,'+R(-16,-4)*PARAMS.dustSpreadGain+'px) scale('+R(1.6,2.6)+')',opacity:0}],
      {duration:R(320,560)*PARAMS.dustLifeGain,easing:'ease-out'}).finished.then(()=>d.remove());
  }
}
function draw(L){
  const speed=Math.abs(L.vx);
  const hop=(L.walking&&!L.air)?-Math.abs(Math.sin(L.gait))*L.hop*PARAMS.gaitBounce*clamp(speed/55,.4,1.25):0;
  const hz=heatHazeOn&&PARAMS.furnaceHeatHaze>0?Math.sin(performance.now()/90+L.idx*1.7)*PARAMS.furnaceHeatHaze*2.4:0;
  L.hopY=hop;
  const tilt=(L.walking&&!L.air)?Math.sin(L.gait)*L.tilt*clamp(speed/55,.3,1.2):0;
  const trAmp=Math.min(L.tremble,PARAMS.trembleCap);
  const tr=trAmp>.02?R(-1,1)*trAmp:0;
  const trY=trAmp>.02?R(-.6,.6)*trAmp:0;
  const trR=trAmp>.02?R(-1,1)*trAmp*PARAMS.trembleRotGain:0;
  L.el.style.transform='translate('+(L.x+tr+hz)+'px,'+(L.y+L.yOff+hop+trY)+'px) rotate('
    +(L.rot+tilt+trR)+'deg) scale('+(L.mirror*L.sx)+','+(L.sy*(heatHazeOn?1+hz*.012:1))+')';
}
function jump(L,v){ /* v is tuned at gravity 1600; scale so jump HEIGHT
  holds at any gravity — gravity then controls fall snappiness only */
  if(!L.air){L.air=true;L.vy=-v*Math.sqrt(PARAMS.gravity/1600);L.trembled=true;}}
function stepOff(L,dir,vx){ /* barely any height: step off, fall GROUND px, no hop up */
  L.floorY=GROUND;L.air=true;L.vy=R(0,PARAMS.dropVelocity*2);L.vx=dir*vx;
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
      if(du>2&&du<(L.w+o.w)/2+PARAMS.hopOverRange&&Math.abs(cy(o)-cy(L))<(L.h+o.h)/2-2){
        jump(L,Math.sqrt(2*1600*(L.h*1.05+6))*PARAMS.hopOverGain);
        L.vx=dir*Math.max(Math.abs(L.vx),L.desired*PARAMS.hopOverBoost);
        break;
      }
    }
  }
  if(L.walking){
    const target=dir*L.desired;
    L.vx+=clamp(target-L.vx,-L.accel*dt,L.accel*dt);
    L.gait+=dt*6.283*L.gaitHz*PARAMS.gaitFreq*(PARAMS.gaitBaseRate+Math.abs(L.vx)/PARAMS.gaitSpeedScale);
  }else if(!L.air){
    L.vx*=Math.exp(-PARAMS.groundFriction*dt);
  }
  if(L.air&&PARAMS.airDrag>0)L.vx*=Math.exp(-PARAMS.airDrag*dt);
  /* max velocity is a real ceiling for free letters; gripped letters may
     travel at hook pull speed or the scoop would leave them behind */
  const vCap=L.hookLocal?Math.max(PARAMS.maxVelocity,PARAMS.hookSpeed*PARAMS.hookPullBoost*PARAMS.scoopSpeedGain):PARAMS.maxVelocity;
  L.vx=clamp(L.vx,-vCap,vCap);
  if(!L.walking&&!L.air&&Math.abs(L.vx)<PARAMS.sleepThreshold)L.vx=0; /* sleep: no jitter */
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
    if(u>wall){L.x-=dir*(u-wall);if(dir*L.vx>0)L.vx*=PARAMS.wallBounce;}
  }
  if(L.air){
    L.vy+=PARAMS.gravity*dt;L.y+=L.vy*dt;
    if(L.y>=L.floorY&&L.vy>0){
      L.y=L.floorY;
      if(L.vy>PARAMS.landingBounceThreshold){L.vy=-L.vy*PARAMS.groundBounce*(1+(R(.75,1.25)-1)*PARAMS.bounceJitterGain);if(Math.abs(L.vy)<PARAMS.bounceMinSpeed)L.vy=0;L.vsy-=2.2*PARAMS.landingSquashGain;dust(L,2);}
      else{L.air=false;L.vsy-=clamp(L.vy/90,1,3.4)*PARAMS.landingSquashGain;L.vsx+=clamp(L.vy/130,.7,2.4)*PARAMS.landingSquashGain;
        if(PARAMS.recoveryWobble>0){L.vsx+=R(-1,1)*PARAMS.recoveryWobble*3.2;L.vrot+=R(-70,70)*PARAMS.recoveryWobble;}
        dust(L,L.vy>PARAMS.dustThreshold?3:1);L.vy=0;}
    }
  }
  /* springs: rotation, squash, slump offset, mirror flip */
  L.vrot+=((L.targetRot-L.rot)*PARAMS.rotSpring-L.vrot*PARAMS.rotDamping)*dt;L.rot=clamp(L.rot+L.vrot*dt,-PARAMS.maxRotation,PARAMS.maxRotation);
  L.vsy+=((L.targetSy-L.sy)*PARAMS.squashSpring-L.vsy*PARAMS.squashDamping)*dt;L.sy=clamp(L.sy+L.vsy*dt,.6,1.3);
  L.vsx+=((L.targetSx-L.sx)*PARAMS.squashSpring-L.vsx*PARAMS.squashDamping)*dt;L.sx=clamp(L.sx+L.vsx*dt,.55,1.35);
  L.yOff+=(L.targetYOff-L.yOff)*Math.min(1,dt*PARAMS.slumpRate);
  L.mirror+=(L.mirrorTarget-L.mirror)*Math.min(1,dt*PARAMS.mirrorRate);
  if(Math.abs(L.mirrorTarget-L.mirror)<.02)L.mirror=L.mirrorTarget;
  L.tremble*=Math.exp(-PARAMS.trembleDecay*dt);
  draw(L);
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
  L.tremble=Math.max(L.tremble,clamp(impact/55,1.2,4.2)*PARAMS.tremble*PARAMS.impactFxGain);
  if(PARAMS.impactChainGain>0&&impact>80)for(const o of letters){
    if(o===L||o.cleared||o.layer!==L.layer)continue;
    const d=Math.abs(wx(o)-wx(L));
    if(d<115)o.tremble=Math.max(o.tremble,clamp(impact/70,0,3.4)*PARAMS.tremble*PARAMS.impactChainGain*(1-d/140));
  }
  if(PARAMS.letterAftershock>0&&impact>90&&busy&&Math.random()<PARAMS.letterAftershock){
    setTimeout(()=>{if(!busy||L.cleared)return;
      L.tremble=Math.max(L.tremble,R(1.6,3.4)*PARAMS.tremble);
      if(!L.air&&Math.random()<.45)jump(L,R(70,140));},R(240,620)/speedFactor);
  }
  if(PARAMS.letterRecoveryTime>0&&impact>90&&L.targetSy===1){
    L.targetSy=.84;const tok=(L.recoverTok=(L.recoverTok||0)+1);
    setTimeout(()=>{if(L.recoverTok===tok&&L.targetSy===.84)L.targetSy=1;},
      PARAMS.letterRecoveryTime/speedFactor);
  }
  if(now-L.lastHit<=PARAMS.fxRateLimit)return; /* squash/dust rate limit */
  L.lastHit=now;
  L.vsy-=clamp(impact/95,.7,3)*PARAMS.impactFxGain;L.vsx+=clamp(impact/150,.4,1.8)*PARAMS.impactFxGain;
  if(PARAMS.recoveryWobble>0){L.vsx+=R(-1,1)*PARAMS.recoveryWobble*2.6;L.vrot+=R(-55,55)*PARAMS.recoveryWobble;}
  dust(L,impact>150?3:2);
}
function noteHit(a,b,impact,dir){
  if(impact<=PARAMS.pileupThreshold*PARAMS.hitNoteFactor)return;
  a.collided=b.collided=true;
  if(a.floorY===GROUND&&b.floorY===GROUND){a.pileHit=b.pileHit=true;}
  const leader=a===leaderRef?a:(b===leaderRef?b:null);
  const other=leader===a?b:a;
  if(leader&&other&&other.floorY===GROUND&&impact>PARAMS.pileupThreshold&&!leaderBraced&&!leaderHit){
    leaderHit=true;leader.walking=false;leader.desired=0;
    leader.mirrorTarget=-1;leader.targetRot=dir*R(6,10)*PARAMS.impactFxGain;
  }
}
function collideLetters(group,dir){
  const stiff=PARAMS.collisionStiffness;
  for(let iter=0;iter<PARAMS.solverIterations;iter++){
    for(let a=0;a<group.length;a++)for(let b=a+1;b<group.length;b++){
      const A=group[a],B=group[b];
      if(A.cleared||B.cleared)continue;
      const dx=wx(B)-wx(A),dy=cy(B)-cy(A);
      const overlapX=(A.w*A.sx+B.w*B.sx)*PARAMS.bodyWidthFactor*(1-.22*PARAMS.pileDensity)-Math.abs(dx);
      const overlapY=(A.h*A.sy+B.h*B.sy)*PARAMS.bodyHeightFactor-Math.abs(dy);
      if(overlapX<=0||overlapY<=0)continue;
      const invA=invMass(A,dir),invB=invMass(B,dir),invSum=invA+invB;
      if(overlapX<overlapY){ /* horizontal contact */
        const nx=dx>=0?1:-1;
        A.x-=nx*overlapX*stiff*(invA/invSum);
        B.x+=nx*overlapX*stiff*(invB/invSum);
        const vn=(B.vx-A.vx)*nx;
        if(vn<0){
          const pers=1+((A.personality||0)+(B.personality||0))/2*PARAMS.collisionPersonality;
          const impact=-vn,e=impact>PARAMS.restitutionThreshold?clamp(PARAMS.restitution*pers,0,1.2):0;
          const j=-(1+e)*vn/invSum;
          A.vx-=j*nx*invA;B.vx+=j*nx*invB;
          const jt=-(B.vy-A.vy)*(PARAMS.friction*PARAMS.frictionGainH*Math.max(0,pers))/invSum; /* friction */
          A.vy-=jt*invA;B.vy+=jt*invB;
          if(A.vy<-PARAMS.liftThreshold)A.air=true;
          if(B.vy<-PARAMS.liftThreshold)B.air=true;
          const spin=(dy>=0?1:-1)*impact*PARAMS.spinFactor*PARAMS.spinSpread;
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
          const impact=-vn,e=impact>PARAMS.vertBounceThreshold?clamp(PARAMS.restitution*PARAMS.vertRestitutionGain*pers,0,1.2):0;
          const j=-(1+e)*vn/invSum;
          A.vy-=j*ny*invA;B.vy+=j*ny*invB;
          if(A.vy<-PARAMS.liftThreshold)A.air=true;
          if(B.vy<-PARAMS.liftThreshold)B.air=true;
          const jt=-(B.vx-A.vx)*PARAMS.friction*Math.max(0,pers)/invSum;
          A.vx-=jt*invA;B.vx+=jt*invB;
          A.vrot+=R(-90,90)*clamp(impact/160,.3,1.4)*PARAMS.spinFactor*PARAMS.spinSpread;
          B.vrot+=R(-90,90)*clamp(impact/160,.3,1.4)*PARAMS.spinFactor*PARAMS.spinSpread;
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
    pushCap:((opts&&opts.pushCap)||1.6)*PARAMS.hookPushGain,
    impulseCap:(opts&&opts.impulseCap)||PARAMS.hookImpulse,
    vx:dt>.003?clamp((ox-prev.ox)/dt,-PARAMS.hookVelocityCap,PARAMS.hookVelocityCap):0,
    vy:dt>.003?clamp((oy-prev.oy)/dt,-PARAMS.hookVelocityCap,PARAMS.hookVelocityCap):0,
    omega:dt>.003?clamp((rot-prev.rot)*Math.PI/180/dt,-PARAMS.hookOmegaCap,PARAMS.hookOmegaCap):0};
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
  const spacing=group.reduce((a,L)=>a+L.w,0)/Math.max(1,group.length)*PARAMS.scoopSpacing;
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
      const ax=clamp((t[0]-wx(L))*hb.capture-L.vx*PARAMS.captureDamping,-PARAMS.captureAccelCap,PARAMS.captureAccelCap);
      const ay=clamp((t[1]-cy(L))*hb.capture-L.vy*PARAMS.captureDamping,-PARAMS.captureAccelCap,PARAMS.captureAccelCap);
      const cap=Math.max(PARAMS.maxVelocity,PARAMS.hookSpeed*PARAMS.hookPullBoost*PARAMS.scoopSpeedGain);
      L.vx=clamp(L.vx+ax*dt,-cap,cap); /* scoop travel speed bound */
      if(L.air||ay<-PARAMS.captureLiftThreshold){L.vy+=ay*dt;if(L.vy<-60)L.air=true;}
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
    const cx=wx(L),cyy=cy(L),r=Math.min(L.w*PARAMS.radiusWidthFactor,L.h*PARAMS.radiusHeightFactor)*PARAMS.captureRadius;
    let best=null;
    for(const pts of poses)for(let k=1;k<pts.length;k++){
      const ax=pts[k-1][0],ay=pts[k-1][1],bx=pts[k][0],by=pts[k][1];
      const abx=bx-ax,aby=by-ay,len2=abx*abx+aby*aby||1;
      const t=clamp(((cx-ax)*abx+(cyy-ay)*aby)/len2,0,1);
      const px=ax+abx*t,py=ay+aby*t;
      const ddx=cx-px,ddy=cyy-py,dist=Math.hypot(ddx,ddy);
      const pen=r+PARAMS.hookStrokeRadius-dist;
      if(pen>0&&(!best||pen>best.pen)){
        const inv=dist>.001?1/dist:0;
        best={pen,px,py,nx:dist>.001?ddx*inv:0,ny:dist>.001?ddy*inv:-1};
      }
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
      const impact=-vn,dvn=Math.min(-PARAMS.hookImpulseGain*vn,hb.impulseCap);
      L.vx+=dvn*best.nx;L.vy+=dvn*best.ny;
      const tx=-best.ny,ty=best.nx,vt=clamp(rvx*tx+rvy*ty,-320,320); /* friction */
      L.vx-=vt*tx*PARAMS.friction*PARAMS.hookFrictionGain;L.vy-=vt*ty*PARAMS.friction*PARAMS.hookFrictionGain; /* fraction, never overshoots */
      L.vrot+=(vt*R(.25,.55)+R(-40,40))*PARAMS.spinFactor*PARAMS.hookSpinSpread;
      impactFx(L,Math.min(impact,320));
      L.vx=clamp(L.vx,-PARAMS.maxVelocity,PARAMS.maxVelocity);L.vy=clamp(L.vy,-PARAMS.maxVerticalSpeed,PARAMS.maxVerticalSpeed);
      if(L.vy<-PARAMS.hookLiftThreshold)L.air=true;
    }
  }
}
let physDir=1;
function physics(t){
  const raw=Math.min(PARAMS.maxFrameTime/1000,(t-lastT)/1000||.016);lastT=t;
  let dt=raw*speedFactor;
  /* Combined extremes (substep rate x frame cap x speed x velocity):
     cap substeps per frame so CPU stays bounded, and cap the substep
     size so a max-velocity letter moves < ~12px per substep — time
     dilates instead of tunnelling through letters or the hook. */
  const n=clamp(Math.ceil(dt*PARAMS.substepRate),1,72);
  dt=Math.min(dt,n/45);
  simMs+=dt*1000;
  dt/=n;
  for(let s=0;s<n;s++){
    for(const L of letters)if(!L.cleared)step(L,dt,physDir);
    hookCollide(dt);
    for(const g of collideGroups)collideLetters(g,physDir);
  }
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
  const W=stageW(),s=clamp(W/PARAMS.scaleRef,PARAMS.scaleMin,PARAMS.scaleMax);
  const old=letters;oldGroup=old;collideGroups=[old]; /* bodies collide from the first step */
  /* re-measure bases at rest so resize cannot stale the choreography */
  const sr=stage.getBoundingClientRect();
  for(const L of old){const r=L.el.getBoundingClientRect();
    L.baseCx=r.left+r.width/2-(sr.left+sr.width/2)-L.x;L.w=r.width;L.h=r.height;
    L.collided=false;L.pileHit=false;L.trembled=false;L.ducked=false;L.hookLocal=null;L.cleared=false;}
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
  stage.style.setProperty('--rim',(dir*PARAMS.rimOffset)+'px');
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
  const bumble=PARAMS.bumbleSpeed*s*(1+(R(.94,1.08)-1)*PARAMS.bumbleJitterGain);
  leader.el.style.zIndex=4;

  if(PARAMS.titleHoldTime>0)await sleep(PARAMS.titleHoldTime); /* title hold */
  /* 1 — exit-side end letter steps to the platform edge, steps off */
  leader.walking=true;leader.desired=clamp(W*PARAMS.approachSpeedFactor,PARAMS.approachMinSpeed,PARAMS.approachMaxSpeed);leader.accel=PARAMS.approachAccel*s;
  if(!await until(()=>uPos(leader,dir)>=uEdge-4,4200)){
    /* recovery: never step off mid-platform — arrive at the edge */
    leader.x=dir*uEdge-leader.baseCx;leader.vx=0;
  }
  leader.walking=false;leader.desired=0;
  if(!await until(()=>!leader.air,700)){leader.y=leader.floorY;leader.vy=0;leader.air=false;}
  if(W20){ /* whimsy 20: peer down, false start, re-approach, peer again.
       peerChance=0 means nobody peers at any whimsy — false start stays. */
    if(PARAMS.peerChance>0){
      leader.targetRot=dir*R(13,18)*PARAMS.peerTiltGain;leader.targetYOff=5*PARAMS.peerTiltGain;leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
      await sleep(R(300,430)*PARAMS.peerHoldGain);leader.targetRot=0;leader.targetYOff=0;
    }
    leader.walking=true;leader.desired=-R(38,50)*s*PARAMS.falseStartGain;leader.accel=300*s*PARAMS.falseStartGain; /* backwards, still facing the drop */
    if(!await until(()=>uPos(leader,dir)<=uEdge-24*s,900)){leader.x=dir*(uEdge-24*s)-leader.baseCx;leader.vx=0;}
    leader.walking=false;leader.desired=0;
    leader.tremble=Math.max(leader.tremble,R(1.6,2.6)*PARAMS.tremble);
    leader.targetRot=-dir*R(7,11)*PARAMS.peerTiltGain;await sleep(170*PARAMS.whimsyBeatGain); /* head-shake: nope */
    leader.targetRot=dir*R(5,8)*PARAMS.peerTiltGain;await sleep(150*PARAMS.whimsyBeatGain);leader.targetRot=0; /* ...fine */
    leader.walking=true;leader.desired=R(80,105)*s*PARAMS.falseStartGain;leader.accel=320*s*PARAMS.falseStartGain;
    if(!await until(()=>uPos(leader,dir)>=uEdge-4,1600)){leader.x=dir*uEdge-leader.baseCx;leader.vx=0;}
    leader.walking=false;leader.desired=0;
    if(!await until(()=>!leader.air,700)){leader.y=leader.floorY;leader.vy=0;leader.air=false;}
    if(PARAMS.peerChance>0){
      leader.targetRot=dir*R(13,18)*PARAMS.peerTiltGain;leader.targetYOff=5*PARAMS.peerTiltGain;leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
      await sleep(R(260,380)*PARAMS.peerHoldGain);leader.targetRot=0;leader.targetYOff=0;
    }
  }
  if(!W20&&Math.random()<PARAMS.peerChance){ /* peer down before stepping off */
    leader.targetRot=dir*R(13,18)*PARAMS.peerTiltGain;leader.targetYOff=5*PARAMS.peerTiltGain;
    leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
    await sleep(R(280,420)*PARAMS.peerHoldGain);leader.targetRot=0;leader.targetYOff=0;
  }
  leader.targetSy=PARAMS.crouchSquash;await sleep(PARAMS.crouchTime);leader.targetSy=1;
  stepOff(leader,dir,R(38,52)*s*PARAMS.stepOffGain); /* barely any height, no hop up */
  if(!await until(()=>!leader.air,1100)){leader.y=leader.floorY;leader.vy=0;leader.air=false;}
  await sleep(R(90,160)*PARAMS.beatHoldGain);

  /* 2 — bumble to the stop point, bouncing gait, alternating tilt */
  leader.walking=true;leader.accel=PARAMS.bumbleAccel*s;
  const bumbleUntil=uMax-R(0,PARAMS.bumbleStopJitter)*s;
  let lookBackAt=performance.now()+R(500,900)/speedFactor;
  await until(()=>{ /* timeout handled by the arrival recovery below */
    const dist=bumbleUntil-uPos(leader,dir);
    leader.desired=clamp(dist*PARAMS.bumbleApproach,bumble,PARAMS.bumbleTopSpeed*s);
    if(PARAMS.leaderLookBack>0&&performance.now()>lookBackAt){ /* look back */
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
  await sleep(140*PARAMS.beatHoldGain);

  /* 3 — mirror around; lean back, then forward, yelling three times
         with a proper delay between yells. Others jump in time and
         tremble; each yell sends a random ~33% of them walking. */
  leader.mirrorTarget=-1;
  await sleep(PARAMS.mirrorDelay);
  if(PARAMS.leaderEgo>0){ /* pose and preen before yelling */
    leader.targetSy=1+.16*(PARAMS.leaderEgo/100);leader.targetRot=dir*R(4,8)*(PARAMS.leaderEgo/100);
    leader.tremble=Math.max(leader.tremble,R(.5,1.1)*PARAMS.tremble*(PARAMS.leaderEgo/100));
    await sleep(PARAMS.leaderEgo*3.4);
    leader.targetSy=1;leader.targetRot=0;
  }
  /* next title starts being pushed in during the yelling */
  const incoming=makeLayer(PAGES[i],2);
  incoming[0].layer.style.opacity='0'; /* hidden until push starts */
  letters=[...old,...incoming];
  const tee=stage.querySelector('.tee'),teeShaft=stage.querySelector('.tee-shaft');
  const pushIn=(async()=>{
    await sleep(PARAMS.incomingDelay); /* sim-ms like every other sleep */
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
        const pk=clamp(e*PARAMS.incomingLead-k*(.008+PARAMS.staggeredEntrance*.055),0,1);
        const from=startX-dir*L.baseCx*PARAMS.incomingBunch; /* bunched together */
        const to=-L.baseCx*PARAMS.arrivalBunch;              /* still squished */
        L.x=from+(to-from)*pk;
        L.sx=L.targetSx=PARAMS.incomingSquish+(1-PARAMS.incomingSquish)*pk;
        L.targetRot=-dir*L.lean*(1-pk*pk*pk)+(L.misRot||0)*pk; /* heels dug in; stop leaning as it is pushed up */
        L.targetYOff=(L.misY||0)*pk;
        L.targetSy=PARAMS.incomingSquashY;
        if(p<1&&Math.random()<Math.min(1,PARAMS.incomingTrembleChance*PARAMS.frameInterval/16))L.tremble=Math.max(L.tremble,R(.5,1.2)*PARAMS.tremble);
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
      await sleep(PARAMS.frameInterval);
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
        await sleep(PARAMS.frameInterval);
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
        await sleep(PARAMS.frameInterval);
      }
      incoming.forEach((L,k)=>{L.x=fromX[k];dust(L,1);});
    }
    const retract=[{opacity:1,transform:'translate(0,0)'},
      {opacity:0,transform:'translate('+(-dir*PARAMS.teeRetractDist)+'px,0)'}];
    tee.animate(retract,{duration:PARAMS.teeRetractTime/speedFactor,easing:'ease-in',fill:'forwards'});
    if(teeShaft)teeShaft.animate(retract,{duration:PARAMS.teeRetractTime/speedFactor,easing:'ease-in',fill:'forwards'});
  })();
  const shuffled=[...rest].sort(()=>Math.random()-.5);
  const yellN=Math.max(1,Math.round(PARAMS.yellCount));
  const waves=Array.from({length:yellN},()=>[]);
  shuffled.forEach((L,k)=>waves[Math.min(yellN-1,Math.floor(k*yellN/Math.max(1,shuffled.length)))].push(L));
  const understudy=(PARAMS.letterUnderstudy>0&&rest.length)
    ?rest[Math.floor(Math.random()*rest.length)]:null;
  const startFollower=async L=>{
    if(PARAMS.letterStubbornness>0){ /* dawdle before obeying */
      L.tremble=Math.max(L.tremble,R(.8,1.8)*PARAMS.tremble*PARAMS.letterStubbornness);
      await sleep(Math.random()*950*PARAMS.letterStubbornness);
      if(dragStarted)return;
    }
    L.el.style.zIndex=4;
    L.baseSpeed=Math.max(bumble*R(1.5,1.85)*PARAMS.followerGain*PARAMS.followerSpeedGain,58*s*PARAMS.followerFloorGain);
    L.cap=Math.max(R(PARAMS.followerCapSpeed-20,PARAMS.followerCapSpeed+20)*s*PARAMS.followerGain,150*s*PARAMS.followerFloorGain);
    L.desired=L.baseSpeed;L.accel=Math.max(PARAMS.followerAccel*s*PARAMS.followerGain,140*s*PARAMS.followerFloorGain);L.walking=true;
    if(!await until(()=>uPos(L,dir)>=uEdge-R(Math.max(0,PARAMS.followerEdgeSpread-9),PARAMS.followerEdgeSpread+9)*s||dragStarted,5200)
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
    if(L.floorY===0&&Math.random()<PARAMS.peerChance){ /* peer down (any whimsy) */
      L.targetRot=dir*R(13,19)*PARAMS.peerTiltGain;L.targetYOff=5*PARAMS.peerTiltGain;L.tremble=Math.max(L.tremble,R(.8,1.8)*PARAMS.tremble);
      await sleep(R(280,460)*PARAMS.peerHoldGain);L.targetRot=0;L.targetYOff=0;
    }
    if(dragStarted)return;
    if(L.floorY===0)stepOff(L,dir,R(46,76)*s*PARAMS.stepOffGain);
    L.desired=Math.max(R(PARAMS.followerRunSpeed-30,PARAMS.followerRunSpeed+30)*s*PARAMS.followerGain,120*s*PARAMS.followerFloorGain);L.walking=true; /* run to the pileup */
  };
  leaderBraced=true; /* early waves may pile into him mid-yell; he holds */
  for(let y=0;y<yellN;y++){
    leader.targetRot=dir*R(10,15)*PARAMS.yellLeanGain;leader.targetSy=1+.07*PARAMS.yellStretchGain;   /* lean back */
    await sleep(R(220,300)*PARAMS.yellBeatGain);
    leader.targetRot=-dir*R(14,19)*PARAMS.yellLeanGain;leader.targetSx=1+.12*PARAMS.yellStretchGain;  /* lean in, yell */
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
    yell.style.left=(wx(leader)-dir*(leader.w/2+PARAMS.yellOffset)-3)+'px';
    yell.style.top=(platformY()+GROUND-leader.h-PARAMS.yellSize-6)+'px';
    leader.tremble=Math.max(leader.tremble,R(1.4,2.2)*PARAMS.tremble*(0.7+0.6*(PARAMS.whimsy/100)));
    yell.style.opacity='1';
    const pg=PARAMS.yellPulseGain;
    yell.animate([{opacity:1,transform:'translate(0,0) scale('+(1+.15*pg)+')',filter:'saturate('+(1-.55*pg)+') brightness('+(1+.3*pg)+')'},
      {opacity:1,transform:'translate(1px,-1px) scale(1)',filter:'saturate('+(1+.15*pg)+') brightness('+(1+.05*pg)+')',offset:.45},
      {opacity:1,transform:'translate(-1px,0) scale('+(1+.05*pg)+')',filter:'saturate('+(1-.4*pg)+') brightness('+(1+.25*pg)+')',offset:.7},
      {opacity:0,transform:'translate(0,0) scale('+(1-.05*pg)+')',filter:'saturate('+(1-.6*pg)+') brightness('+(1+.35*pg)+')'}],
      {duration:PARAMS.yellFlashTime/speedFactor,easing:'linear',fill:'forwards'});
    for(let ec=0;ec<Math.round(PARAMS.yellEchoCount);ec++){ /* echo !s */
      const echo=document.createElement('div');echo.className='yell';echo.textContent='!';
      echo.style.fontSize=(PARAMS.yellSize*(.72-ec*.13))+'px';
      echo.style.color='hsl(0 '+PARAMS.yellSaturation+'% 52%)';
      echo.style.left=(wx(leader)-dir*(leader.w/2+PARAMS.yellOffset+13+ec*11)-3)+'px';
      echo.style.top=(platformY()+GROUND-leader.h-PARAMS.yellSize-6+ec*4)+'px';
      stage.appendChild(echo);
      echo.animate([{opacity:.75},{opacity:.75,offset:.4},{opacity:0}],
        {duration:PARAMS.yellFlashTime*.8/speedFactor,delay:(170+ec*190)/speedFactor,
         easing:'linear',fill:'both'}).finished.then(()=>echo.remove());
    }
    if(PARAMS.yellBackfire>0&&Math.random()<PARAMS.yellBackfire/200){ /* blown back */
      leader.vx-=dir*R(120,210)*s;leader.vrot+=R(-160,160)*PARAMS.spinFactor;
      leader.tremble=Math.max(leader.tremble,R(2,3.6)*PARAMS.tremble);
      if(!leader.air)jump(leader,R(80,150));
    }
    rest.forEach((L,k)=>setTimeout(()=>{
      if(!L.walking&&!L.collided){jump(L,R(150,235)*Math.max(s,.82)*PARAMS.yellJumpGain);}
      L.tremble=Math.max(L.tremble,R(2.4,5)*PARAMS.tremble);
      L.vrot+=R(-90,90)*PARAMS.spinFactor;
    },(k*R(14,46)*PARAMS.yellStaggerGain)/speedFactor));
    await sleep(R(300,380)*PARAMS.yellBeatGain);
    waves[y].forEach((L,k)=>setTimeout(()=>startFollower(L),(k*R(60,170)*PARAMS.waveStaggerGain)/speedFactor));
    leader.targetRot=0;leader.targetSx=1;leader.targetSy=1;
    if(y<yellN-1)await sleep(PARAMS.yellGap*(1+(R(.9,1.1)-1)*PARAMS.yellGapJitterGain)); /* real delay between yells */
  }

  /* 4 — leader turns back around, continues slightly slower; followers
         gain speed as they close, until the traffic pileup jams
         on-screen behind the leader. */
  if(W40){ /* whimsy 40: double-take before turning */
    leader.targetRot=dir*R(8,12)*PARAMS.peerTiltGain;await sleep(200*PARAMS.whimsyBeatGain);
    leader.targetRot=-dir*R(6,10)*PARAMS.peerTiltGain;leader.tremble=Math.max(leader.tremble,1.6*PARAMS.tremble);
    await sleep(220*PARAMS.whimsyBeatGain);leader.targetRot=0;
  }
  leaderBraced=false;
  leader.mirrorTarget=1;
  if(!leaderHit){leader.walking=true;leader.desired=bumble*R(.76,.86)*PARAMS.resumeSpeedGain;leader.accel=PARAMS.resumeAccel*s;}
  rest.forEach(L=>{if(L.walking)L.baseSpeed=Math.max(bumble*R(1.42,1.62)*PARAMS.followerGain*PARAMS.followerSpeedGain,54*s*PARAMS.followerFloorGain);});
  await until(()=>{
    if(uPos(leader,dir)>=uMax&&leader.walking){leader.walking=false;leader.desired=0;}
    for(const L of rest){
      if(!L.walking)continue;
      const dist=uPos(leader,dir)-uPos(L,dir);
      L.desired=Math.min(L.cap,L.baseSpeed+Math.max(0,PARAMS.pileupRange*s-dist)*PARAMS.pileupGain*PARAMS.followerGain);
    }
    /* every follower body-hit the pileup — or jammed solid against it
       (gentle arrivals / high threshold must not stall the sequence);
       single-letter titles complete when the leader reaches its stop */
    if(PARAMS.alphabetSolidarity>0&&leader.walking&&rest.some(L=>uPos(leader,dir)-uPos(L,dir)>230*s))
      leader.desired*=1-.5*(PARAMS.alphabetSolidarity/100); /* wait for stragglers */
    return (leaderHit||rest.length===0||uPos(leader,dir)>=uMax-2)
      &&rest.every(L=>L.pileHit||(L.floorY===GROUND
        &&uPos(leader,dir)-uPos(L,dir)<(leader.w+L.w)*PARAMS.jamDistanceGain&&Math.abs(L.vx)<PARAMS.jamSpeed));
  },6800);
  /* recovery: pileup never formed (gentle extremes / dilated physics).
     The hook captures by position either way — mark the jam, stop the
     letters, and let the hook do its job instead of dragging runners. */
  if(rest.some(L=>!L.pileHit)){
    for(const L of old){L.pileHit=true;L.vx*=.25;}
    leaderHit=true;
  }
  for(const L of old){L.walking=false;L.desired=0;}
  await sleep(PARAMS.pileSettleTime); /* let the jumble settle, trembling — hook is coming */
  if(PARAMS.dominoGossip>0){ /* ripple through the settled pile */
    [...old].sort((a,b)=>uPos(b,dir)-uPos(a,dir)).forEach((L,k)=>setTimeout(()=>{
      if(Math.random()<PARAMS.dominoGossip/100*.85){
        if(!L.air)jump(L,R(55,115)*(PARAMS.dominoGossip/100+.35));
        L.tremble=Math.max(L.tremble,R(1,2.4)*PARAMS.tremble);
        L.vrot+=R(-70,70)*PARAMS.spinFactor;}
    },k*65/speedFactor));
    await sleep(240);
  }
  if(PARAMS.pilePeekaboo>0&&rest.length){ /* pop up for a look */
    const peekers=rest.filter(()=>Math.random()<PARAMS.pilePeekaboo/100*.7);
    peekers.forEach((L,k)=>setTimeout(()=>{
      if(!L.air){jump(L,R(150,225));L.mirrorTarget=-1;L.tremble=Math.max(L.tremble,R(1,2)*PARAMS.tremble);
        setTimeout(()=>{L.mirrorTarget=1;},340/speedFactor);}
    },k*130/speedFactor));
    if(peekers.length)await sleep(300);
  }
  if(PARAMS.badStackingDecisions>0){ /* try to climb the pile */
    rest.forEach(L=>{if(Math.random()<PARAMS.badStackingDecisions/100*.6&&!L.air){
      jump(L,R(185,265));L.vx=dir*R(70,140)*s;L.vrot+=R(-120,120)*PARAMS.spinFactor;}});
    await sleep(320);
  }
  if(PARAMS.pileCollapseChance>0&&Math.random()<PARAMS.pileCollapseChance){
    old.forEach(L=>{L.vx-=dir*R(40,150)*s;if(!L.air&&Math.random()<.6)jump(L,R(80,170));
      L.vrot+=R(-180,180)*PARAMS.spinFactor;L.tremble=Math.max(L.tremble,R(1.6,3)*PARAMS.tremble);dust(L,2);});
    await sleep(380);
  }
  if(W60){ /* whimsy 60: one pops out of the pile, lands back in */
    const pop=rest[Math.floor(Math.random()*rest.length)];
    if(pop){jump(pop,R(170,240)*PARAMS.whimsyJumpGain);pop.vrot+=R(-220,220)*PARAMS.spinFactor;}
    await sleep(300*PARAMS.whimsyBeatGain);
  }
  if(W40){ /* whimsy 40: domino ripple hop through the jumble */
    [...old].sort((a,b)=>uPos(b,dir)-uPos(a,dir)).forEach((L,k)=>setTimeout(()=>{
      if(!L.air)jump(L,R(105,165)*PARAMS.whimsyJumpGain);
      L.vrot+=R(-80,80)*PARAMS.spinFactor;L.tremble=Math.max(L.tremble,R(1,2)*PARAMS.tremble);
    },k*PARAMS.dominoStagger/speedFactor));
    await sleep((300+old.length*45)*PARAMS.whimsyBeatGain);
  }
  await Promise.race([pushIn,sleep(PARAMS.hookWaitCap)]); /* incoming mostly arrived; hook need not wait */
  if(W60){ /* whimsy 60: one incoming letter arrived backwards */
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
  if(W80){ /* whimsy 80: heel-dig shuffle, incoming settle one by one */
    incoming.forEach((L,k)=>setTimeout(()=>{
      L.tremble=Math.max(L.tremble,R(1.2,2.4)*PARAMS.tremble);L.vrot+=R(-70,70)*PARAMS.spinFactor;
    },k*90/speedFactor));
    await sleep(320*PARAMS.whimsyBeatGain);
  }

  /* 5 — the hook. It comes out promptly, shaft extending offscreen,
         slides in overhead past the pileup to just past the leftmost
         letter, lowers behind the group and pulls back slightly
         faster, dragging the jumble off through real stroke collisions
         + capture spring (letters collide with each other throughout).
         A small chance per letter to slip the grip: stragglers get a
         second yank, then a third (guaranteed grip on the last pass). */
  dragStarted=true;collideGroups=[old];
  if(PARAMS.playingDead>0)old.forEach(L=>{ /* go limp in the scoop */
    if(Math.random()<PARAMS.playingDead/100*.7){
      L.playingDead=true;L.targetRot=R(-1,1)*PARAMS.maxRotation;L.targetSy=.68;L.tremble=0;}});
  if(PARAMS.hookTelegraph>0){ /* loom overhead before entering */
    const teleT0=simMs,teleW0=performance.now();
    while(true){
      const tp=phase(teleT0,teleW0,PARAMS.hookTelegraph);
      const peek=Math.sin(tp*Math.PI);
      drawHook(W/2+dir*(W/2+130-95*peek),platformY()-PARAMS.hookOverHeight,-dir*PARAMS.hookEntryTilt,dir,.25+.75*peek);
      old.forEach(L=>{L.tremble=Math.max(L.tremble,peek*R(.6,1.4)*PARAMS.tremble);});
      if(tp>=1)break;
      await sleep(PARAMS.frameInterval);
    }
  }
  let remaining=old.filter(L=>!L.cleared);
  let yank=0;
  while(remaining.length){
    /* defensive: anything already offstage counts as taken */
    for(const L of remaining)if(dir>0?wx(L)>W+PARAMS.clearMargin:wx(L)<-PARAMS.clearMargin){L.cleared=true;L.el.remove();}
    remaining=remaining.filter(L=>!L.cleared);
    if(!remaining.length)break;
    yank++;
    const slip=yank>=Math.max(1,PARAMS.maxYanks)?0
      :PARAMS.slipChance*(yank===1?1:PARAMS.slipDecay);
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
    const targetU=leftU-PARAMS.hookReach+PARAMS.hookTargetBias*(rightU-leftU)*.5;
    const overY=platformY()-PARAMS.hookOverHeight; /* curve clears the heads */
    const gripY=platformY()+GROUND-PARAMS.hookGripHeight; /* curve wraps the group */
    let hookU=W/2+PARAMS.hookEntryDistance;  /* starts offscreen */
    let snagged=false;
    /* entry: overhead, steady, slight ease as it reaches the far side */
    let last=simMs;
    const entryTarget=targetU-PARAMS.hookOvershoot;
    const entryW0=performance.now();
    while(hookU>entryTarget){
      if(performance.now()-entryW0>9000/Math.max(.05,speedFactor)+4000){hookU=entryTarget;break;} /* rAF stall */
      const now=simMs,dt=(now-last)/1000;last=now;
      const dist=hookU-entryTarget;
      hookU-=PARAMS.hookSpeed*clamp(dist/PARAMS.hookEntryEase,PARAMS.hookEntryFloor,1)*dt;
      if(hookU<entryTarget)hookU=entryTarget;
      moveHook(remaining,W/2+dir*hookU,overY,-dir*PARAMS.hookEntryTilt,dir,0,
        {pushCap:1.1,impulseCap:PARAMS.hookImpulse*PARAMS.entryImpulseGain});
      if(!snagged&&PARAMS.hookSnagging>0&&hookU<rightU+30&&hookU>leftU){
        snagged=true;
        if(Math.random()<PARAMS.hookSnagging/100){ /* snag and shake free */
          const snagL=remaining[Math.floor(Math.random()*remaining.length)];
          snagL.tremble=Math.max(snagL.tremble,R(2.4,4.4)*PARAMS.tremble);
          if(!snagL.air)jump(snagL,R(70,140));
          const snagT0=simMs,snagW0=performance.now(),snagDur=R(320,620)*(PARAMS.hookSnagging/100+.4);
          while(true){
            const sp=phase(snagT0,snagW0,snagDur);
            moveHook(remaining,W/2+dir*(hookU+Math.sin(sp*22)*3.5),overY+Math.sin(sp*17)*3,
              -dir*(PARAMS.hookEntryTilt+Math.sin(sp*20)*7),dir,0,
              {pushCap:1.1,impulseCap:PARAMS.hookImpulse*PARAMS.entryImpulseGain});
            if(sp>=1)break;
            await sleep(PARAMS.frameInterval);
          }
          last=simMs;
        }
      }
      await sleep(PARAMS.frameInterval);
    }
    if(PARAMS.hookOvershoot>0){ /* back up to the real target */
      last=simMs;
      const overW0=performance.now();
      while(hookU<targetU){
        if(performance.now()-overW0>6000/Math.max(.05,speedFactor)+3000){hookU=targetU;break;}
        const now=simMs,dt=(now-last)/1000;last=now;
        hookU+=PARAMS.hookSpeed*.55*dt;
        if(hookU>targetU)hookU=targetU;
        moveHook(remaining,W/2+dir*hookU,overY,-dir*PARAMS.hookEntryTilt,dir,0,
          {pushCap:1.1,impulseCap:PARAMS.hookImpulse*PARAMS.entryImpulseGain});
        await sleep(PARAMS.frameInterval);
      }
    }
    /* lower behind the group */
    const lowT0=simMs,lowW0=performance.now();
    while(true){
      const p=phase(lowT0,lowW0,PARAMS.hookLowerTime);
      const e=p*p*(3-2*p);
      moveHook(remaining,W/2+dir*targetU,overY+(gripY-overY)*e,
        -dir*(PARAMS.hookEntryTilt-(PARAMS.hookEntryTilt-PARAMS.hookGripTilt)*e),dir,0,
        {pushCap:1.3,impulseCap:PARAMS.hookImpulse*PARAMS.lowerImpulseGain});
      if(p>=1)break;
      await sleep(PARAMS.frameInterval);
    }
    if(PARAMS.hookFishing>0){ /* dangle and bob before gripping */
      const fishT0=simMs,fishW0=performance.now(),fishDur=PARAMS.hookFishing*5.2;
      while(true){
        const fp=phase(fishT0,fishW0,fishDur);
        const bob=Math.sin(fp*Math.PI*2*(1+PARAMS.hookFishing/45))*(4+PARAMS.hookFishing*.14)*(1-fp*.5);
        moveHook(remaining,W/2+dir*targetU,gripY+bob,-dir*PARAMS.hookGripTilt,dir,0,
          {pushCap:1.3,impulseCap:PARAMS.hookImpulse*PARAMS.lowerImpulseGain});
        if(fp>=1)break;
        await sleep(PARAMS.frameInterval);
      }
    }
    /* grip: squish into the scoop, spring ramps in */
    captureHook(remaining,gripped,dir,(rightU-leftU)/2+PARAMS.scoopCenterOffset);
    gripped.forEach(L=>{L.targetSx*=PARAMS.gripSquish;if(!L.playingDead)L.targetRot+=R(-PARAMS.gripTiltSpread,PARAMS.gripTiltSpread);
      L.tremble=Math.max(L.tremble,R(1,2.4)*PARAMS.tremble);});
    const sqT0=simMs,sqW0=performance.now();
    while(true){
      const p=phase(sqT0,sqW0,PARAMS.hookGripTime);
      moveHook(remaining,W/2+dir*targetU,gripY,-dir*PARAMS.hookGripTilt,dir,
        PARAMS.hookSpring*(PARAMS.springRampStart+(1-PARAMS.springRampStart)*p)*(1+PARAMS.hookTension),{pushCap:1.4});
      if(p>=1)break;
      await sleep(PARAMS.frameInterval);
    }
    if(W80&&yank===1){ /* whimsy 80: struggle beat in the scoop */
      gripped.forEach(L=>{L.tremble=Math.max(L.tremble,R(2,4)*PARAMS.tremble);
        if(Math.random()<PARAMS.struggleChance)jump(L,R(120,200)*PARAMS.whimsyJumpGain);L.vrot+=R(-160,160)*PARAMS.spinFactor;});
      await sleep(380*PARAMS.whimsyBeatGain);
      captureHook(remaining,gripped,dir,(rightU-leftU)/2+PARAMS.scoopCenterOffset);
    }
    /* pull back, slightly faster than entry, letters tumbling with it;
       slipped letters get shoved by the curve but stay on-stage */
    if(yank===1&&gripped.length&&PARAMS.hookSecondThoughts>0
        &&Math.random()<PARAMS.hookSecondThoughts/100){ /* hesitate, back up */
      const hesT0=simMs,hesW0=performance.now(),hesDur=R(340,560);
      gripped.forEach(L=>{L.tremble=Math.max(L.tremble,R(1.4,2.8)*PARAMS.tremble);});
      while(true){
        const hp=phase(hesT0,hesW0,hesDur);
        const back=Math.sin(hp*Math.PI)*PARAMS.hookSecondThoughts*.38;
        moveHook(remaining,W/2+dir*(targetU-back),gripY,-dir*PARAMS.hookGripTilt,dir,
          PARAMS.hookSpring*(1+PARAMS.hookTension),{pushCap:1.4});
        if(hp>=1)break;
        await sleep(PARAMS.frameInterval);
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
    while((hookU<W/2+PARAMS.pullClearDistance||gripped.some(L=>!L.cleared))
        &&hookU<W/2+W+280&&simMs-pullT0<12000*PARAMS.timeoutGain
        &&performance.now()-pullW0<12000*PARAMS.timeoutGain/Math.max(.05,speedFactor)*3+4000){
      const now=simMs,dt=(now-last)/1000;last=now;
      const rampP=PARAMS.pullRampTime>0?clamp((now-pullT0)/PARAMS.pullRampTime,0,1):1;
      const ramp=PARAMS.pullRampStart+(1-PARAMS.pullRampStart)*Math.pow(rampP,Math.max(.2,1+PARAMS.titleExitEase));
      hookU+=PARAMS.hookSpeed*PARAMS.hookPullBoost*ramp*(1-.42*PARAMS.hookResistance)*dt;
      const rot=-dir*(PARAMS.hookGripTilt+PARAMS.pullTiltGain*clamp((hookU-targetU)/Math.max(1,W),0,1));
      moveHook(remaining,W/2+dir*hookU,gripY,rot,dir,
        PARAMS.hookSpring*(1+PARAMS.hookTension)*(1-.45*PARAMS.hookResistance),
        {pushCap:1.7});
      for(const L of remaining){
        if(L.cleared)continue;
        if(gripped.includes(L)){
          if(!L.playingDead)L.targetRot+=dir*R(1,3.5);
          if(PARAMS.hookResistance>0)L.tremble=Math.max(L.tremble,PARAMS.hookResistance*R(1.2,2.6)*PARAMS.tremble);
          if(Math.random()<Math.min(1,PARAMS.dragTrembleChance*PARAMS.frameInterval/16))L.tremble=Math.max(L.tremble,R(.8,2)*PARAMS.tremble);
          if(dir>0?wx(L)>W+PARAMS.clearMargin:wx(L)<-PARAMS.clearMargin){L.cleared=true;L.el.remove();}
        }else{ /* slipped: knocked about, but never carried offstage */
          if(PARAMS.letterCling>0&&gripped.length){ /* cling toward the scoop */
            const gx=gripped.reduce((a,g)=>a+wx(g),0)/gripped.length;
            L.vx+=clamp(gx-wx(L),-90,90)*PARAMS.letterCling*dt*7;
          }
          if(dir*L.vx>PARAMS.slippedCapSpeed)L.vx=dir*PARAMS.slippedCapSpeed;
          const u=uPos(L,dir),wall=W/2-PARAMS.slippedWallMargin;
          if(u>wall){L.x-=dir*(u-wall);if(dir*L.vx>0)L.vx*=PARAMS.slippedBounce;}
        }
      }
      if(W100&&!escaped&&gripped.length>2&&hookU>rightU){
        escaped=true; /* whimsy 100: one tries to escape mid-drag */
        if(Math.random()<PARAMS.escapeChance){
          const escL=gripped[Math.floor(Math.random()*gripped.length)];
          if(escL&&!escL.cleared){jump(escL,R(200,280)*PARAMS.whimsyJumpGain);
            escL.vrot+=R(-240,240)*PARAMS.spinFactor;dust(escL,3);}
        }
      }
      await sleep(PARAMS.frameInterval);
    }
    hookBody=null;
    if(PARAMS.releaseKick>0)remaining.forEach(L=>{ /* kick on release */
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
        L.hookLocal=null;L.targetSx=1;L.targetSy=1;L.playingDead=false;L.mirrorTarget=-1;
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
  await pushIn; /* slow T pusher finishes here — it must never outlive the
                   sequence and fight the settle tween */
  await sleep(PARAMS.postClearHold);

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
  while(true){
    const p=phase(yankT0,yankW0,yankDur);
    const e=p*p*(3-2*p);
    const hookU=(W/2+110)-(W+240)*e; /* exit side to far side */
    const rot=-dir*(PARAMS.yankBackTiltStart+PARAMS.yankBackTiltGain*e);
    moveHook(incoming,W/2+dir*hookU,yankY,rot,dir,0,
      {pushCap:.65,impulseCap:PARAMS.hookImpulse*PARAMS.yankImpulseGain,
       opacity:p>.93?1-(p-.93)/.07:1});
    for(const L of incoming){
      if(reacted.has(L)||!L.collided)continue;
      reacted.add(L);L.trembled=true;L.targetRot=0; /* contacted: stop leaning */
      if(!L.air)jump(L,R(90,150)*Math.max(s,.82)*PARAMS.yankBackJumpGain);
    }
    if(p>=1)break;
    await sleep(PARAMS.frameInterval);
  }
  drawHook(-dir*200,yankY,0,dir,0);hookBody=null;
  if(!await until(()=>incoming.every(L=>!L.air),900))
    incoming.forEach(L=>{L.y=L.floorY;L.vy=0;L.air=false;});
  await sleep(R(200,300)*PARAMS.glowLeadGain+PARAMS.furnaceDelay); /* trembling, then the glow */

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
    const rise=Math.max(.02,PARAMS.glowRise),fall=Math.max(rise+.02,PARAMS.glowFall);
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
    const flick=PARAMS.flickerBase+Math.random()*.5*PARAMS.furnaceFlicker; /* furnace flicker */
    dark.style.opacity=String(clamp(env*PARAMS.darkAmount*PARAMS.furnaceBrightness,0,.45));
    glow.style.opacity=String(clamp(env*flick*PARAMS.furnaceBrightness,0,PARAMS.glowCap));
    glow.style.transform='scaleX('+(1+Math.random()*PARAMS.glowJitter)+')';
    glowTop.style.opacity=String(clamp(env*flick*PARAMS.glowTopGain*PARAMS.furnaceBrightness,0,.34));
    if(!glowReacted&&p>=PARAMS.reactPoint){
      glowReacted=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&Math.random()<PARAMS.reactChance){
          jump(L,R(205,335)*Math.max(s,.82)*PARAMS.reactJumpGain);L.tremble=R(2.4,4.9)*PARAMS.tremble;
          L.vrot+=R(-100,100)*PARAMS.spinFactor;
        }else if(wasTrembled[k]){
          L.targetYOff=R(3.5,6)*PARAMS.slumpGain;L.targetSy=1-.13*PARAMS.slumpGain;L.targetRot=R(-5.5,5.5)*PARAMS.slumpGain;
        }
      });
      if(PARAMS.furnaceRejectsOne>0&&Math.random()<PARAMS.furnaceRejectsOne/100
          &&incoming.length>1){ /* spat back out */
        const rej=incoming[Math.floor(Math.random()*incoming.length)];
        rej.vx=-dir*R(150,240)*s;rej.vrot+=R(-220,220)*PARAMS.spinFactor;
        rej.tremble=Math.max(rej.tremble,R(2.4,4.2)*PARAMS.tremble);
        if(!rej.air)jump(rej,R(160,260));dust(rej,3);
      }
    }
    if(W100&&!glowReacted2&&p>=PARAMS.flarePoint){ /* the flare catches a few more */
      glowReacted2=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&!L.air&&Math.random()<PARAMS.flareChance){
          jump(L,R(150,240)*Math.max(s,.82)*PARAMS.flareJumpGain);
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
    await sleep(PARAMS.frameInterval);
  }
  incoming.forEach(L=>{L.x=0;L.y=0;L.vx=0;L.vy=0;L.air=false;L.rot=0;L.targetRot=0;L.sx=1;L.sy=1;L.hookLocal=null;draw(L);});
  incoming[0].layer.style.zIndex=3;
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  busy=false;ff=false;readParams();
  if(deferred.size){ /* queued layout changes land now, marks clear */
    clearDeferred();renderStatic();
  }else renderDots();
}
/* --- grouped parameter controls with tap-tooltips -----------------------
   Built from DEFS so controls, data-* attributes and tooltips can never
   drift apart. Tap a parameter name for its tooltip (what it does,
   range, default); tap elsewhere or the x to dismiss. */
/* Named presets: partial parameter maps applied through the same
   input path as manual edits (modified dots, queued layout changes
   and live application all behave identically). 'Defaults' resets
   every parameter. Unspecified parameters keep their current value. */
const PRESETS={
  'Defaults':null,
  'Sensible':{whimsy:0,speed:.85,slipChance:.08,furnaceBrightness:.35,
    yellEchoCount:0,leaderEgo:0,yellBackfire:0,leaderLookBack:0,
    dominoGossip:0,letterUnderstudy:0,badStackingDecisions:0,
    playingDead:0,alphabetEntanglement:0,pilePeekaboo:0,hookFishing:0,
    hookSnagging:0,hookSecondThoughts:0,hookLeaveBehind:0,pusherStamp:0,
    pusherDoubleTap:0,pusherMisalignment:0,furnaceAppetite:0,
    furnaceBurp:0,letterWitnessProtection:0,alphabetSolidarity:0,
    furnaceRejectsOne:0},
  'Unhinged':{whimsy:100,speed:1.15,slipChance:.3,yellEchoCount:5,
    tremble:1.8,leaderEgo:90,yellBackfire:70,leaderLookBack:80,
    dominoGossip:90,letterUnderstudy:80,badStackingDecisions:85,
    playingDead:70,alphabetEntanglement:80,pilePeekaboo:85,
    hookFishing:90,hookSnagging:90,hookSecondThoughts:80,
    hookLeaveBehind:75,pusherStamp:90,pusherDoubleTap:80,
    pusherMisalignment:60,furnaceAppetite:95,furnaceBurp:85,
    letterWitnessProtection:60,alphabetSolidarity:70,
    furnaceRejectsOne:40},
  'Physics Apocalypse':{gravity:2600,restitution:.6,friction:0,
    collisionStiffness:.25,spinFactor:1.6,maxVelocity:520,
    solverIterations:1,substepRate:25,maxFrameTime:80,hookSpeed:560,
    tremble:2.5,whimsy:60},
  'Miserable Title':{titles:'DISAPPOINTMENT, INCONVENIENCE, BUREAUCRACY, REGRET',
    speed:.5,letterSpacing:.3,stageHeight:150,platformHeight:24,
    incomingDelay:3000,yellGap:1800,furnaceBrightness:1.2,whimsy:0,
    dotStyle:'none'},
};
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
  const setParam=(k,v)=>{
    const c=controls[k];if(!c)return;
    if(c.inp.type==='checkbox')c.inp.checked=(v===true||+v===1);
    else c.inp.value=v;
    c.inp.dispatchEvent(new Event('input',{bubbles:true}));
    if(k==='titles')c.inp.dispatchEvent(new Event('change',{bubbles:true}));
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
  const tools=document.createElement('div');tools.className='ptools';
  const search=document.createElement('input');
  search.type='search';search.placeholder='Search parameters by name…';
  search.setAttribute('aria-label','Search parameters by name');
  tools.appendChild(search);
  const presetRow=document.createElement('div');presetRow.className='presets';
  const presetLabel=document.createElement('span');presetLabel.textContent='Presets';
  presetRow.appendChild(presetLabel);
  for(const name of Object.keys(PRESETS)){
    const b=document.createElement('button');
    b.type='button';b.textContent=name;
    b.setAttribute('aria-label','Apply preset '+name);
    b.addEventListener('click',()=>{
      const preset=PRESETS[name];
      if(preset===null){ /* Defaults: reset everything modified */
        for(const d of DEFS)if(controls[d[1]]&&isModified(d,controls[d[1]].inp))
          setParam(d[1],d[6]);
      }else for(const [k,v] of Object.entries(preset))setParam(k,v);
    });
    presetRow.appendChild(b);
  }
  const searchCount=document.createElement('span');
  searchCount.className='psearch-count';searchCount.setAttribute('aria-live','polite');
  presetRow.appendChild(searchCount);
  tools.appendChild(presetRow);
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
    resetGroup.setAttribute('aria-label','Reset all '+g+' parameters to defaults');
    resetGroup.addEventListener('click',()=>{
      for(const d of DEFS.filter(x=>x[0]===g))
        if(controls[d[1]]&&isModified(d,controls[d[1]].inp))setParam(d[1],d[6]);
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
      resetBtn.setAttribute('aria-label','Reset '+d[2]+' to default ('+d[6]+(d[7]?' '+d[7]:'')+')');
      resetBtn.title='Reset to default';
      resetBtn.addEventListener('click',()=>setParam(k,d[6]));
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
      if(k==='fontSize')fmtOut();
      inp.addEventListener('input',()=>{
        if(k==='fontSize'){const v=+inp.value; /* 1-13px is useless: snap to auto or 14 */
          if(v>0&&v<14)inp.value=v<7?0:14;}
        root.dataset[k]=inp.type==='checkbox'?(inp.checked?'1':'0'):inp.value;
        /* layout change mid-sequence: queued until it ends, and the
           control says so instead of silently doing nothing */
        if(busy&&DEFERRED_KEYS.has(k)){deferred.add(k);wrap.classList.add('deferred');}
        readParams();
        if(inp.type==='checkbox')out.textContent=inp.checked?'on':'off';
        else if(k==='titles'){if(wrap.classList.contains('deferred'))out.textContent='queued';}
        else fmtOut();
        refreshModified(k);
        if(!busy&&(k==='titles'||k==='fontSize'||k==='letterSpacing'
            ||k==='stageHeight'||k==='dotStyle'||k.indexOf('show')===0
            ||k==='platformHeight'||k==='platformWidth'||k==='massVariance')){
          if(k==='titles'&&document.activeElement===inp)return; /* apply on blur */
          renderStatic();
        }
      });
      inp.addEventListener('change',()=>{
        if(k==='titles'){
          const parsed=inp.value.split(',').map(x=>x.trim()).filter(Boolean);
          if(!parsed.length){inp.value=PAGES.join(', ');root.dataset.titles=inp.value;readParams();}
          else if(!busy)renderStatic();
        }
      });
      wrap.appendChild(inp);
      grid.appendChild(wrap);
    }
    host.appendChild(det);
  }
  for(const d of DEFS)refreshModified(d[1]);
  /* report height so an embedding page can size the frame to fit */
  const report=()=>{
    try{parent.postMessage({type:'vibed-demo-height',
      h:Math.ceil(document.body.scrollHeight)},'*');}catch(e){}
  };
  if(window.ResizeObserver)new ResizeObserver(report).observe(document.body);
  host.addEventListener('toggle',report,true);
  report();
}
readParams();renderStatic();buildParams();
requestAnimationFrame(t=>{lastT=t;physics(t);});
let resizeT=0;
addEventListener('resize',()=>{clearTimeout(resizeT);
  resizeT=setTimeout(()=>{if(!busy)renderStatic();},180);});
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

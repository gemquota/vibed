/* Slapstick Marquee — cycling header / page switcher.
   Procedural physics choreography (Three Stooges), all randomised:
   1. The exit-side end letter (rightmost going next) steps to the end of
      a platform barely longer than the word and steps off: a barely-any-
      height drop (platform-height, default 7px) to the bottom of the line
      area, no hop up. It bumbles (bouncing gait, alternating tilt) to a
      stop well on-screen (stop-margin) — the pileup never leaves the
      stage on its own; the hook is needed.
   2. It mirrors around and yells three times, with a real delay between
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
      next title is pushed in by a sideways T whose shaft also extends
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
   54 parameters (content, stage, choreography, physics, hook, furnace,
   visibility) are data-* attributes on the root; the demo builds grouped
   collapsible controls with tap-tooltips from the same definitions.
   Clicking an arrow mid-sequence speeds it up by data-speedup.
   Reduced motion: instant swap. */
const DEFS=[
 /* group, key, label, min, max, step, default, unit, tooltip */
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
 ['Choreography','whimsy','whimsy',0,100,20,0,'','Notches 0/20/40/60/80/100, each adding a mechanic: 20 false start + extra peer-downs, 40 double-take + domino ripple, 60 pop-out + backwards letter, 80 struggle + heel-dig shuffle, 100 furnace flare + escape attempt. Default 0.'],
 ['Choreography','yellGap','yell gap',200,2000,50,800,'ms','Delay between the three yells.'],
 ['Choreography','yellSize','! size',10,36,1,20,'px','Size of the plain ! above the leader. No circle, ever.'],
 ['Choreography','yellSaturation','! saturation',0,100,5,45,'%','Colour saturation of the !; it pulses saturation + brightness once per yell.'],
 ['Choreography','peerChance','peer chance',0,1,.05,.45,'','Chance a letter peers down before stepping off. Works at any whimsy; whimsy 20 adds the leader false start.'],
 ['Choreography','bumbleSpeed','bumble speed',40,130,1,61,'px/s','Leader walking speed. Followers start faster and gain.'],
 ['Choreography','followerGain','follower gain',.55,2.2,.05,1,'x','How hard followers accelerate into the pileup.'],
 ['Choreography','stopMargin','pileup stop',40,100,5,84,'px','How far from the exit edge the leader stops, so the pileup stays on-screen and the hook is needed. Capped on narrow stages so the leader can still step off the platform.'],
 ['Choreography','incomingDelay','incoming delay',0,4000,100,1200,'ms','Wait before the next title starts being pushed in. 0 = during the yelling, as before.'],
 ['Choreography','incomingSquish','incoming squish',.4,1,.01,.72,'×','How squished incoming letters are while pushed. Lower = more compressed, springs back on arrival.'],
 ['Choreography','incomingBounce','incoming bounce',0,.05,.002,.011,'','Stick-slip skid while pushed in. 0 = smooth glide, higher = juddering bounce.'],
 ['Choreography','tPusherSpeed','T pusher speed',.45,2.5,.05,1,'x','How fast the T pusher shoves the next title in.'],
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
 ['Hook','hookSpeed','hook speed',110,560,10,290,'px/s','How fast the hook slides in past the pileup.'],
 ['Hook','hookPullBoost','pull boost',1,2.2,.05,1.3,'x','Pull-back speed relative to entry: slightly faster by default.'],
 ['Hook','slipChance','slip chance',0,.65,.01,.14,'','Chance each letter slips the hook grip per yank, forcing another pass.'],
 ['Hook','maxYanks','max yanks',1,4,1,3,'','Hook passes before the grip is guaranteed (2nd/3rd yank for stragglers). Slip chance only applies when this is 2 or more.'],
 ['Hook','hookSpring','hook spring',40,420,5,165,'','Capture-spring strength holding gripped letters in the scoop.'],
 ['Hook','captureRadius','capture radius',.7,1.4,.05,1,'x','Size of the hook stroke collision body.'],
 ['Hook','hookImpulse','hook impulse cap',60,380,10,290,'px/s','Max velocity the hook stroke can impart on contact (entry/yank-back use a fraction of it). Low = never wipes letters out.'],
 ['Furnace','furnaceBrightness','brightness',0,1.2,.05,.45,'','Incinerator glow brightness. Faint by default; 0 = no glow (letters still react to the heat).'],
 ['Furnace','furnaceDistance','distance',.12,1,.04,.45,'x stage','How far the glow reaches in from offscreen, as a fraction of stage width.'],
 ['Furnace','furnaceHue','hue',0,70,1,28,'deg','Glow hue: 0 red, 28 orange, 55 amber.'],
 ['Furnace','furnaceDelay','delay',0,1600,50,250,'ms','Pause after the yank-back before the furnace glow.'],
 ['Furnace','furnaceDuration','duration',500,2600,50,1500,'ms','How long the glow burns.'],
 ['Visibility','showPlatform','platform',null,null,null,1,'','Show the platform plank.'],
 ['Visibility','showTpusher','T pusher',null,null,null,1,'','Show the sideways T pusher (shaft extends offscreen).'],
 ['Visibility','showHook','hook',null,null,null,1,'','Show the hook (shaft extends offscreen). Physics still applies.'],
];
const PARAMS={};
for(const d of DEFS)PARAMS[d[1]]=d[6];
let PAGES=String(PARAMS.titles).split(',').map(s=>s.trim()).filter(Boolean);
let i=0,busy=false,ff=false;
let speedFactor=PARAMS.speed;
const root=document.querySelector('.cyc');
const stage=root.querySelector('.stage'),dots=root.nextElementSibling;
const prevBtn=root.querySelector('.prev'),nextBtn=root.querySelector('.next');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    ROW=clamp(62+(PARAMS.stageHeight-172)*.35,56,104);
    stage.style.height=PARAMS.stageHeight+'px';
    stage.style.fontSize=PARAMS.fontSize>0?Math.max(14,PARAMS.fontSize)+'px':'';
    stage.style.letterSpacing=PARAMS.letterSpacing+'em';
  }
  /* whimsy adds beats; a touch of slowdown on top */
  speedFactor=PARAMS.speed/(1+0.3*(PARAMS.whimsy/100))*(ff?PARAMS.speedup:1);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms/speedFactor));
async function until(cond,timeout){const t0=performance.now();
  while(!cond()&&performance.now()-t0<timeout/speedFactor)await sleep(16);}
let letters=[],oldGroup=[],collideGroups=[],leaderHit=false,lastT=0,leaderRef=null,leaderBraced=false,leaderUMax=1e9,busySince=0,dragStarted=false;
let hookBody=null,currentPlankHalf=0; /* hookBody: swept stroke-capsule collider */
let GROUND=7; /* platform height param: barely any height by default */
let ROW=62; /* letter-row distance from stage bottom; scales with stage height */
function stageW(){return stage.clientWidth;}
function platformY(){return stage.clientHeight-ROW;}
function makeLayer(word,z){
  const layer=document.createElement('div');layer.className='layer';layer.style.zIndex=z;layer.style.paddingBottom=ROW+'px';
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
      gait:R(0,6.28),gaitHz:R(1.9,2.6),hop:R(3,5.5),tilt:R(5,8.5),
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
    +'<div class="glow glowtop"></div><div class="tee"></div><div class="yell"></div>';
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
  for(let k=0;k<n;k++){
    const d=document.createElement('div');d.className='dust';
    d.style.left=(wx(L)+R(-12,12))+'px';
    d.style.top=(platformY()+L.floorY-4)+'px';
    stage.appendChild(d);
    d.animate([{transform:'translate(0,0) scale(1)',opacity:.8},
      {transform:'translate('+R(-26,26)+'px,'+R(-16,-4)+'px) scale('+R(1.6,2.6)+')',opacity:0}],
      {duration:R(320,560),easing:'ease-out'}).finished.then(()=>d.remove());
  }
}
function draw(L){
  const speed=Math.abs(L.vx);
  const hop=(L.walking&&!L.air)?-Math.abs(Math.sin(L.gait))*L.hop*PARAMS.gaitBounce*clamp(speed/55,.4,1.25):0;
  L.hopY=hop;
  const tilt=(L.walking&&!L.air)?Math.sin(L.gait)*L.tilt*clamp(speed/55,.3,1.2):0;
  const trAmp=Math.min(L.tremble,6.5);
  const tr=trAmp>.02?R(-1,1)*trAmp:0;
  const trY=trAmp>.02?R(-.6,.6)*trAmp:0;
  const trR=trAmp>.02?R(-1,1)*trAmp*1.6:0;
  L.el.style.transform='translate('+(L.x+tr)+'px,'+(L.y+L.yOff+hop+trY)+'px) rotate('
    +(L.rot+tilt+trR)+'deg) scale('+(L.mirror*L.sx)+','+L.sy+')';
}
function jump(L,v){ /* v is tuned at gravity 1600; scale so jump HEIGHT
  holds at any gravity — gravity then controls fall snappiness only */
  if(!L.air){L.air=true;L.vy=-v*Math.sqrt(PARAMS.gravity/1600);L.trembled=true;}}
function stepOff(L,dir,vx){ /* barely any height: step off, fall GROUND px, no hop up */
  L.floorY=GROUND;L.air=true;L.vy=R(0,16);L.vx=dir*vx;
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
        jump(L,Math.sqrt(2*1600*(L.h*1.05+6)));
        L.vx=dir*Math.max(Math.abs(L.vx),L.desired*1.6);
        break;
      }
    }
  }
  if(L.walking){
    const target=dir*L.desired;
    L.vx+=clamp(target-L.vx,-L.accel*dt,L.accel*dt);
    L.gait+=dt*6.283*L.gaitHz*PARAMS.gaitFreq*(.45+Math.abs(L.vx)/75);
  }else if(!L.air){
    L.vx*=Math.exp(-7*dt);
  }
  if(L.air&&PARAMS.airDrag>0)L.vx*=Math.exp(-PARAMS.airDrag*dt);
  /* max velocity is a real ceiling for free letters; gripped letters may
     travel at hook pull speed or the scoop would leave them behind */
  const vCap=L.hookLocal?Math.max(PARAMS.maxVelocity,PARAMS.hookSpeed*PARAMS.hookPullBoost*1.15):PARAMS.maxVelocity;
  L.vx=clamp(L.vx,-vCap,vCap);
  if(!L.walking&&!L.air&&Math.abs(L.vx)<PARAMS.sleepThreshold)L.vx=0; /* sleep: no jitter */
  L.x+=L.vx*dt;
  /* pileup wall: before the hook drags, no old letter leaves the stage */
  if(busy&&!dragStarted&&oldGroup.includes(L)){
    const wall=stageW()/2-10,u=uPos(L,dir);
    if(u>wall){L.x-=dir*(u-wall);if(dir*L.vx>0)L.vx*=.15;}
  }
  if(L.air){
    L.vy+=PARAMS.gravity*dt;L.y+=L.vy*dt;
    if(L.y>=L.floorY&&L.vy>0){
      L.y=L.floorY;
      if(L.vy>235){L.vy=-L.vy*PARAMS.groundBounce*R(.75,1.25);if(Math.abs(L.vy)<40)L.vy=0;L.vsy-=2.2;dust(L,2);}
      else{L.air=false;L.vsy-=clamp(L.vy/90,1,3.4);L.vsx+=clamp(L.vy/130,.7,2.4);
        dust(L,L.vy>190?3:1);L.vy=0;}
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
  let m=(L.walking||L.air)?1:.8;
  if(L===leaderRef&&(leaderBraced||uPos(L,dir)>=leaderUMax-2))m=.16;
  return m/Math.max(.15,L.mass||1);
}
function impactFx(L,impact){
  const now=performance.now();
  L.tremble=Math.max(L.tremble,clamp(impact/55,1.2,4.2)*PARAMS.tremble);
  if(now-L.lastHit<=170)return; /* squash/dust at most ~6x/sec per letter */
  L.lastHit=now;
  L.vsy-=clamp(impact/95,.7,3);L.vsx+=clamp(impact/150,.4,1.8);
  dust(L,impact>150?3:2);
}
function noteHit(a,b,impact,dir){
  if(impact<=PARAMS.pileupThreshold*.85)return;
  a.collided=b.collided=true;
  if(a.floorY===GROUND&&b.floorY===GROUND){a.pileHit=b.pileHit=true;}
  const leader=a===leaderRef?a:(b===leaderRef?b:null);
  const other=leader===a?b:a;
  if(leader&&other&&other.floorY===GROUND&&impact>PARAMS.pileupThreshold&&!leaderBraced&&!leaderHit){
    leaderHit=true;leader.walking=false;leader.desired=0;
    leader.mirrorTarget=-1;leader.targetRot=dir*R(6,10);
  }
}
function collideLetters(group,dir){
  const stiff=PARAMS.collisionStiffness;
  for(let iter=0;iter<4;iter++){
    for(let a=0;a<group.length;a++)for(let b=a+1;b<group.length;b++){
      const A=group[a],B=group[b];
      if(A.cleared||B.cleared)continue;
      const dx=wx(B)-wx(A),dy=cy(B)-cy(A);
      const overlapX=(A.w*A.sx+B.w*B.sx)*.44-Math.abs(dx);
      const overlapY=(A.h*A.sy+B.h*B.sy)*.46-Math.abs(dy);
      if(overlapX<=0||overlapY<=0)continue;
      const invA=invMass(A,dir),invB=invMass(B,dir),invSum=invA+invB;
      if(overlapX<overlapY){ /* horizontal contact */
        const nx=dx>=0?1:-1;
        A.x-=nx*overlapX*stiff*(invA/invSum);
        B.x+=nx*overlapX*stiff*(invB/invSum);
        const vn=(B.vx-A.vx)*nx;
        if(vn<0){
          const impact=-vn,e=impact>45?PARAMS.restitution:0;
          const j=-(1+e)*vn/invSum;
          A.vx-=j*nx*invA;B.vx+=j*nx*invB;
          const jt=-(B.vy-A.vy)*(PARAMS.friction*.72)/invSum; /* friction */
          A.vy-=jt*invA;B.vy+=jt*invB;
          if(A.vy<-70)A.air=true;
          if(B.vy<-70)B.air=true;
          const spin=(dy>=0?1:-1)*impact*PARAMS.spinFactor;
          A.vrot+=spin*R(.18,.45);B.vrot-=spin*R(.18,.45);
          impactFx(A,impact);impactFx(B,impact);
          noteHit(A,B,impact,dir);
          if(impact>145&&Math.random()<.3){ /* hard hit: one bounces up */
            const up=A.vx*nx>0?A:B;
            if(!up.air)jump(up,clamp(impact*R(.65,.95),120,235));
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
          const impact=-vn,e=impact>60?PARAMS.restitution*1.15:0;
          const j=-(1+e)*vn/invSum;
          A.vy-=j*ny*invA;B.vy+=j*ny*invB;
          if(A.vy<-70)A.air=true;
          if(B.vy<-70)B.air=true;
          const jt=-(B.vx-A.vx)*PARAMS.friction/invSum;
          A.vx-=jt*invA;B.vx+=jt*invB;
          A.vrot+=R(-90,90)*clamp(impact/160,.3,1.4)*PARAMS.spinFactor;
          B.vrot+=R(-90,90)*clamp(impact/160,.3,1.4)*PARAMS.spinFactor;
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
  const now=performance.now();
  const prev=(hookBody&&hookBody.group===group)?hookBody:{ox,oy,rot,t:now};
  const dt=(now-prev.t)/1000*speedFactor;
  hookBody={group,ox,oy,rot,dir,capture,t:now,
    prevOx:prev.ox,prevOy:prev.oy,prevRot:prev.rot,
    pushCap:(opts&&opts.pushCap)||1.6,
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
  const spacing=group.reduce((a,L)=>a+L.w,0)/Math.max(1,group.length)*.82;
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
      const ax=clamp((t[0]-wx(L))*hb.capture-L.vx*11,-2800,2800);
      const ay=clamp((t[1]-cy(L))*hb.capture-L.vy*11,-2800,2800);
      const cap=Math.max(PARAMS.maxVelocity,PARAMS.hookSpeed*PARAMS.hookPullBoost*1.15);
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
    const cx=wx(L),cyy=cy(L),r=Math.min(L.w*.62,L.h*.52)*PARAMS.captureRadius;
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
      const impact=-vn,dvn=Math.min(-1.18*vn,hb.impulseCap);
      L.vx+=dvn*best.nx;L.vy+=dvn*best.ny;
      const tx=-best.ny,ty=best.nx,vt=clamp(rvx*tx+rvy*ty,-320,320); /* friction */
      L.vx-=vt*tx*PARAMS.friction*.8;L.vy-=vt*ty*PARAMS.friction*.8; /* fraction, never overshoots */
      L.vrot+=(vt*R(.25,.55)+R(-40,40))*PARAMS.spinFactor;
      impactFx(L,Math.min(impact,320));
      L.vx=clamp(L.vx,-PARAMS.maxVelocity,PARAMS.maxVelocity);L.vy=clamp(L.vy,-430,430);
      if(L.vy<-80)L.air=true;
    }
  }
}
let physDir=1;
function physics(t){
  const raw=Math.min(.033,(t-lastT)/1000||.016);lastT=t;
  let dt=raw*speedFactor;
  const n=Math.max(1,Math.ceil(dt/.0083));dt/=n; /* 120Hz substeps: no tunnelling */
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
  i=(i+dir+PAGES.length)%PAGES.length;
  if(reduced){renderStatic();return;}
  busy=true;busySince=performance.now();physDir=dir;leaderHit=false;leaderBraced=false;hookBody=null;
  const W20=PARAMS.whimsy>=20,W40=PARAMS.whimsy>=40,W60=PARAMS.whimsy>=60,
        W80=PARAMS.whimsy>=80,W100=PARAMS.whimsy>=100;
  const W=stageW(),s=clamp(W/520,.75,1.3);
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
  const bumble=PARAMS.bumbleSpeed*s*R(.94,1.08);
  leader.el.style.zIndex=4;

  /* 1 — exit-side end letter steps to the platform edge, steps off */
  leader.walking=true;leader.desired=clamp(W*.38,90,190);leader.accel=420*s;
  await until(()=>uPos(leader,dir)>=uEdge-4,4200);
  leader.walking=false;leader.desired=0;
  await until(()=>!leader.air,700);
  if(W20){ /* whimsy 20: peer down, false start, re-approach, peer again */
    leader.targetRot=dir*R(13,18);leader.targetYOff=5;leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
    await sleep(R(300,430));leader.targetRot=0;leader.targetYOff=0;
    leader.walking=true;leader.desired=-R(38,50)*s;leader.accel=300*s; /* backwards, still facing the drop */
    await until(()=>uPos(leader,dir)<=uEdge-24*s,900);
    leader.walking=false;leader.desired=0;
    leader.tremble=Math.max(leader.tremble,R(1.6,2.6)*PARAMS.tremble);
    leader.targetRot=-dir*R(7,11);await sleep(170); /* head-shake: nope */
    leader.targetRot=dir*R(5,8);await sleep(150);leader.targetRot=0; /* ...fine */
    leader.walking=true;leader.desired=R(80,105)*s;leader.accel=320*s;
    await until(()=>uPos(leader,dir)>=uEdge-4,1600);
    leader.walking=false;leader.desired=0;
    await until(()=>!leader.air,700);
    leader.targetRot=dir*R(13,18);leader.targetYOff=5;leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
    await sleep(R(260,380));leader.targetRot=0;leader.targetYOff=0;
  }
  if(!W20&&Math.random()<PARAMS.peerChance){ /* peer down before stepping off */
    leader.targetRot=dir*R(13,18);leader.targetYOff=5;
    leader.tremble=Math.max(leader.tremble,R(.8,1.6)*PARAMS.tremble);
    await sleep(R(280,420));leader.targetRot=0;leader.targetYOff=0;
  }
  leader.targetSy=.78;await sleep(130);leader.targetSy=1;
  stepOff(leader,dir,R(38,52)*s); /* barely any height, no hop up */
  await until(()=>!leader.air,1100);
  await sleep(R(90,160));

  /* 2 — bumble to the stop point, bouncing gait, alternating tilt */
  leader.walking=true;leader.accel=170*s;
  const bumbleUntil=uMax-R(0,10)*s;
  await until(()=>{
    const dist=bumbleUntil-uPos(leader,dir);
    leader.desired=clamp(dist*.62,bumble,168*s);
    return dist<=3;
  },4200);
  leader.walking=false;leader.desired=0;
  await sleep(140);

  /* 3 — mirror around; lean back, then forward, yelling three times
         with a proper delay between yells. Others jump in time and
         tremble; each yell sends a random ~33% of them walking. */
  leader.mirrorTarget=-1;
  await sleep(190);
  /* next title starts being pushed in during the yelling */
  const incoming=makeLayer(PAGES[i],2);
  incoming[0].layer.style.opacity='0'; /* hidden until push starts */
  letters=[...old,...incoming];
  const tee=stage.querySelector('.tee'),teeShaft=stage.querySelector('.tee-shaft');
  const pushIn=(async()=>{
    await sleep(PARAMS.incomingDelay/speedFactor);
    incoming[0].layer.style.opacity='';
    const dur=R(4000,4400)*(0.85+0.3*(PARAMS.whimsy/100))/PARAMS.tPusherSpeed,t0=performance.now();
    if(tee.getAnimations)tee.getAnimations().forEach(a=>a.cancel());
    if(teeShaft&&teeShaft.getAnimations)teeShaft.getAnimations().forEach(a=>a.cancel());
    tee.textContent=dir>0?'⊣':'⊢';tee.style.opacity='1';tee.style.transform='';
    if(teeShaft){teeShaft.style.opacity='1';teeShaft.style.transform='';}
    const startX=-dir*W*.68;
    for(const L of incoming){
      L.lean=R(6.5,10.5);L.tremble=R(.5,1.1)*PARAMS.tremble;
    }
    while(true){
      const p=clamp((performance.now()-t0)*speedFactor/dur,0,1);
      const stick=p+Math.sin(p*Math.PI*5)*PARAMS.incomingBounce*(1-p); /* stick-slip skid */
      const e=stick*stick*(3-2*stick);
      incoming.forEach((L,k)=>{
        const pk=clamp(e*1.07-k*.008,0,1);
        const from=startX-dir*L.baseCx*.55;      /* bunched together */
        const to=-L.baseCx*.18;                  /* still squished */
        L.x=from+(to-from)*pk;
        L.sx=L.targetSx=PARAMS.incomingSquish+(1-PARAMS.incomingSquish)*pk;
        L.targetRot=-dir*L.lean*(1-pk*pk*pk);    /* heels dug in; stop leaning as it is pushed up */
        L.targetSy=.97;
        if(p<1&&Math.random()<.06)L.tremble=Math.max(L.tremble,R(.5,1.2)*PARAMS.tremble);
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
    const retract=[{opacity:1,transform:'translate(0,0)'},
      {opacity:0,transform:'translate('+(-dir*70)+'px,0)'}];
    tee.animate(retract,{duration:420/speedFactor,easing:'ease-in',fill:'forwards'});
    if(teeShaft)teeShaft.animate(retract,{duration:420/speedFactor,easing:'ease-in',fill:'forwards'});
  })();
  const shuffled=[...rest].sort(()=>Math.random()-.5);
  const waves=[[],[],[]];
  shuffled.forEach((L,k)=>waves[Math.min(2,Math.floor(k*3/Math.max(1,shuffled.length)))].push(L));
  const startFollower=async L=>{
    L.el.style.zIndex=4;
    L.baseSpeed=Math.max(bumble*R(1.5,1.85)*PARAMS.followerGain,58*s);
    L.cap=Math.max(R(270,310)*s*PARAMS.followerGain,150*s);
    L.desired=L.baseSpeed;L.accel=Math.max(300*s*PARAMS.followerGain,140*s);L.walking=true;
    await until(()=>uPos(L,dir)>=uEdge-R(2,20)*s||dragStarted,5200);
    if(dragStarted)return;
    L.walking=false;L.desired=0;
    await until(()=>!L.air||dragStarted,900); /* land the last hop-over first */
    if(dragStarted)return;
    if(L.floorY===0&&Math.random()<PARAMS.peerChance){ /* peer down (any whimsy) */
      L.targetRot=dir*R(13,19);L.targetYOff=5;L.tremble=Math.max(L.tremble,R(.8,1.8)*PARAMS.tremble);
      await sleep(R(280,460));L.targetRot=0;L.targetYOff=0;
    }
    if(dragStarted)return;
    if(L.floorY===0)stepOff(L,dir,R(46,76)*s);
    L.desired=Math.max(R(205,265)*s*PARAMS.followerGain,120*s);L.walking=true; /* run to the pileup */
  };
  leaderBraced=true; /* early waves may pile into him mid-yell; he holds */
  for(let y=0;y<3;y++){
    leader.targetRot=dir*R(10,15);leader.targetSy=1.07;   /* lean back */
    await sleep(R(220,300));
    leader.targetRot=-dir*R(14,19);leader.targetSx=1.12;  /* lean in, yell */
    /* plain ! — no circle, low saturation, one at a time, pulsing
       saturation + brightness, flashing once per yell */
    if(yell.getAnimations)yell.getAnimations().forEach(a=>a.cancel());
    yell.textContent='!';
    yell.style.fontSize=PARAMS.yellSize+'px';
    yell.style.color='hsl(0 '+PARAMS.yellSaturation+'% 52%)';
    yell.style.left=(wx(leader)-dir*(leader.w/2+12)-3)+'px';
    yell.style.top=(platformY()+GROUND-leader.h-PARAMS.yellSize-6)+'px';
    leader.tremble=Math.max(leader.tremble,R(1.4,2.2)*PARAMS.tremble*(0.7+0.6*(PARAMS.whimsy/100)));
    yell.style.opacity='1';
    yell.animate([{opacity:1,transform:'translate(0,0) scale(1.15)',filter:'saturate(.45) brightness(1.3)'},
      {opacity:1,transform:'translate(1px,-1px) scale(1)',filter:'saturate(1.15) brightness(1.05)',offset:.45},
      {opacity:1,transform:'translate(-1px,0) scale(1.05)',filter:'saturate(.6) brightness(1.25)',offset:.7},
      {opacity:0,transform:'translate(0,0) scale(.95)',filter:'saturate(.4) brightness(1.35)'}],
      {duration:640/speedFactor,easing:'linear',fill:'forwards'});
    rest.forEach((L,k)=>setTimeout(()=>{
      if(!L.walking&&!L.collided){jump(L,R(150,235)*Math.max(s,.82));}
      L.tremble=Math.max(L.tremble,R(2.4,5)*PARAMS.tremble);
      L.vrot+=R(-90,90)*PARAMS.spinFactor;
    },(k*R(14,46))/speedFactor));
    await sleep(R(300,380));
    waves[y].forEach((L,k)=>setTimeout(()=>startFollower(L),(k*R(60,170))/speedFactor));
    leader.targetRot=0;leader.targetSx=1;leader.targetSy=1;
    if(y<2)await sleep(PARAMS.yellGap*R(.9,1.1)); /* real delay between yells */
  }

  /* 4 — leader turns back around, continues slightly slower; followers
         gain speed as they close, until the traffic pileup jams
         on-screen behind the leader. */
  if(W40){ /* whimsy 40: double-take before turning */
    leader.targetRot=dir*R(8,12);await sleep(200);
    leader.targetRot=-dir*R(6,10);leader.tremble=Math.max(leader.tremble,1.6*PARAMS.tremble);
    await sleep(220);leader.targetRot=0;
  }
  leaderBraced=false;
  leader.mirrorTarget=1;
  if(!leaderHit){leader.walking=true;leader.desired=bumble*R(.76,.86);leader.accel=120*s;}
  rest.forEach(L=>{if(L.walking)L.baseSpeed=Math.max(bumble*R(1.42,1.62)*PARAMS.followerGain,54*s);});
  await until(()=>{
    if(uPos(leader,dir)>=uMax&&leader.walking){leader.walking=false;leader.desired=0;}
    for(const L of rest){
      if(!L.walking)continue;
      const dist=uPos(leader,dir)-uPos(L,dir);
      L.desired=Math.min(L.cap,L.baseSpeed+Math.max(0,320*s-dist)*1.35*PARAMS.followerGain);
    }
    /* every follower body-hit the pileup — or jammed solid against it
       (gentle arrivals / high threshold must not stall the sequence);
       single-letter titles complete when the leader reaches its stop */
    return (leaderHit||rest.length===0||uPos(leader,dir)>=uMax-2)
      &&rest.every(L=>L.pileHit||(L.floorY===GROUND
        &&uPos(leader,dir)-uPos(L,dir)<(leader.w+L.w)*1.7&&Math.abs(L.vx)<80));
  },6800);
  for(const L of old){L.walking=false;L.desired=0;}
  await sleep(280); /* let the jumble settle, trembling — hook is coming */
  if(W60){ /* whimsy 60: one pops out of the pile, lands back in */
    const pop=rest[Math.floor(Math.random()*rest.length)];
    if(pop){jump(pop,R(170,240));pop.vrot+=R(-220,220)*PARAMS.spinFactor;}
    await sleep(300);
  }
  if(W40){ /* whimsy 40: domino ripple hop through the jumble */
    [...old].sort((a,b)=>uPos(b,dir)-uPos(a,dir)).forEach((L,k)=>setTimeout(()=>{
      if(!L.air)jump(L,R(105,165));
      L.vrot+=R(-80,80)*PARAMS.spinFactor;L.tremble=Math.max(L.tremble,R(1,2)*PARAMS.tremble);
    },k*75/speedFactor));
    await sleep(300+old.length*45);
  }
  await Promise.race([pushIn,sleep(2600)]); /* incoming mostly arrived; hook need not wait */
  if(W60){ /* whimsy 60: one incoming letter arrived backwards */
    const backwards=incoming[Math.floor(Math.random()*incoming.length)];
    if(backwards){
      backwards.mirrorTarget=-1;
      await sleep(320);
      backwards.mirrorTarget=1;jump(backwards,R(130,190));
      backwards.tremble=Math.max(backwards.tremble,R(1.8,3)*PARAMS.tremble);
      backwards.vrot+=R(-90,90)*PARAMS.spinFactor;
      await sleep(260);
    }
  }
  if(W80){ /* whimsy 80: heel-dig shuffle, incoming settle one by one */
    incoming.forEach((L,k)=>setTimeout(()=>{
      L.tremble=Math.max(L.tremble,R(1.2,2.4)*PARAMS.tremble);L.vrot+=R(-70,70)*PARAMS.spinFactor;
    },k*90/speedFactor));
    await sleep(320);
  }

  /* 5 — the hook. It comes out promptly, shaft extending offscreen,
         slides in overhead past the pileup to just past the leftmost
         letter, lowers behind the group and pulls back slightly
         faster, dragging the jumble off through real stroke collisions
         + capture spring (letters collide with each other throughout).
         A small chance per letter to slip the grip: stragglers get a
         second yank, then a third (guaranteed grip on the last pass). */
  dragStarted=true;collideGroups=[old];
  let remaining=old.filter(L=>!L.cleared);
  let yank=0;
  while(remaining.length){
    /* defensive: anything already offstage counts as taken */
    for(const L of remaining)if(dir>0?wx(L)>W+26:wx(L)<-26){L.cleared=true;L.el.remove();}
    remaining=remaining.filter(L=>!L.cleared);
    if(!remaining.length)break;
    yank++;
    const slip=yank>=Math.max(1,PARAMS.maxYanks)?0
      :PARAMS.slipChance*(yank===1?1:.35);
    let gripped=remaining.filter(()=>Math.random()>=slip);
    if(!gripped.length)gripped=[remaining[Math.floor(Math.random()*remaining.length)]];
    const leftU=Math.min(...remaining.map(L=>uPos(L,dir)));
    const rightU=Math.max(...remaining.map(L=>uPos(L,dir)));
    const targetU=leftU-16; /* just past the leftmost letter */
    const overY=platformY()-74;              /* curve clears the heads */
    const gripY=platformY()+GROUND-16;       /* curve wraps the group */
    let hookU=W/2+130;                       /* starts offscreen */
    /* entry: overhead, steady, slight ease as it reaches the far side */
    let last=performance.now();
    while(hookU>targetU){
      const now=performance.now(),dt=(now-last)/1000*speedFactor;last=now;
      const dist=hookU-targetU;
      hookU-=PARAMS.hookSpeed*clamp(dist/110,.38,1)*dt;
      if(hookU<targetU)hookU=targetU;
      moveHook(remaining,W/2+dir*hookU,overY,-dir*10,dir,0,
        {pushCap:1.1,impulseCap:PARAMS.hookImpulse*.55});
      await sleep(16);
    }
    /* lower behind the group */
    const lowT0=performance.now();
    while(true){
      const p=clamp((performance.now()-lowT0)*speedFactor/300,0,1);
      const e=p*p*(3-2*p);
      moveHook(remaining,W/2+dir*targetU,overY+(gripY-overY)*e,-dir*(10-2*e),dir,0,
        {pushCap:1.3,impulseCap:PARAMS.hookImpulse*.7});
      if(p>=1)break;
      await sleep(16);
    }
    /* grip: squish into the scoop, spring ramps in */
    captureHook(remaining,gripped,dir,(rightU-leftU)/2+14);
    gripped.forEach(L=>{L.targetSx*=.85;L.targetRot+=R(-9,9);
      L.tremble=Math.max(L.tremble,R(1,2.4)*PARAMS.tremble);});
    const sqT0=performance.now();
    while(true){
      const p=clamp((performance.now()-sqT0)*speedFactor/280,0,1);
      moveHook(remaining,W/2+dir*targetU,gripY,-dir*8,dir,
        PARAMS.hookSpring*(.3+.7*p),{pushCap:1.4});
      if(p>=1)break;
      await sleep(16);
    }
    if(W80&&yank===1){ /* whimsy 80: struggle beat in the scoop */
      gripped.forEach(L=>{L.tremble=Math.max(L.tremble,R(2,4)*PARAMS.tremble);
        if(Math.random()<.6)jump(L,R(120,200));L.vrot+=R(-160,160)*PARAMS.spinFactor;});
      await sleep(380);
      captureHook(remaining,gripped,dir,(rightU-leftU)/2+14);
    }
    /* pull back, slightly faster than entry, letters tumbling with it;
       slipped letters get shoved by the curve but stay on-stage */
    let escaped=false;
    last=performance.now();
    const pullT0=performance.now();
    /* keep travelling until every gripped letter is actually offstage:
       a weak hook spring / fast pull must not leave letters behind for
       phantom extra yanks when slip chance is 0 */
    while((hookU<W/2+120||gripped.some(L=>!L.cleared))
        &&hookU<W/2+W+280&&performance.now()-pullT0<12000/speedFactor){
      const now=performance.now(),dt=(now-last)/1000*speedFactor;last=now;
      const ramp=.55+.45*clamp((now-pullT0)*speedFactor/380,0,1);
      hookU+=PARAMS.hookSpeed*PARAMS.hookPullBoost*ramp*dt;
      const rot=-dir*(8+16*clamp((hookU-targetU)/Math.max(1,W),0,1));
      moveHook(remaining,W/2+dir*hookU,gripY,rot,dir,PARAMS.hookSpring,
        {pushCap:1.7});
      for(const L of remaining){
        if(L.cleared)continue;
        if(gripped.includes(L)){
          L.targetRot+=dir*R(1,3.5);
          if(Math.random()<.08)L.tremble=Math.max(L.tremble,R(.8,2)*PARAMS.tremble);
          if(dir>0?wx(L)>W+26:wx(L)<-26){L.cleared=true;L.el.remove();}
        }else{ /* slipped: knocked about, but never carried offstage */
          if(dir*L.vx>150)L.vx=dir*150;
          const u=uPos(L,dir),wall=W/2-14;
          if(u>wall){L.x-=dir*(u-wall);if(dir*L.vx>0)L.vx*=.15;}
        }
      }
      if(W100&&!escaped&&gripped.length>2&&hookU>rightU){
        escaped=true; /* whimsy 100: one tries to escape mid-drag */
        const escL=gripped[Math.floor(Math.random()*gripped.length)];
        if(escL&&!escL.cleared){jump(escL,R(200,280));
          escL.vrot+=R(-240,240)*PARAMS.spinFactor;dust(escL,3);}
      }
      await sleep(16);
    }
    hookBody=null;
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
        L.hookLocal=null;L.targetSx=1;L.mirrorTarget=-1;
        L.tremble=Math.max(L.tremble,R(2,4)*PARAMS.tremble);
        if(Math.random()<.5)jump(L,R(110,180));
        L.vrot+=R(-90,90)*PARAMS.spinFactor;
      });
      drawHook(W/2+dir*(W/2+160),gripY,-dir*24,dir,0);
      await sleep(R(420,620));
      remaining.forEach(L=>{L.mirrorTarget=1;L.targetRot=R(-6,6);});
    }
  }
  old[0].layer.remove();letters=incoming;oldGroup=incoming;collideGroups=[incoming];
  await pushIn; /* slow T pusher finishes here — it must never outlive the
                   sequence and fight the settle tween */
  await sleep(130);

  /* 6 — hook yanks back overhead across the new title, tip grazing;
         letters react only on actual stroke contact, and the gentle
         capped push/impulse means its back never wipes them out */
  const yankY=platformY()-30;
  const reacted=new Set();
  incoming.forEach(L=>{L.collided=false;L.hookLocal=null;});
  const yankT0=performance.now(),yankDur=1150;
  while(true){
    const p=clamp((performance.now()-yankT0)*speedFactor/yankDur,0,1);
    const e=p*p*(3-2*p);
    const hookU=(W/2+110)-(W+240)*e; /* exit side to far side */
    const rot=-dir*(14+38*e);
    moveHook(incoming,W/2+dir*hookU,yankY,rot,dir,0,
      {pushCap:.65,impulseCap:PARAMS.hookImpulse*.42,
       opacity:p>.93?1-(p-.93)/.07:1});
    for(const L of incoming){
      if(reacted.has(L)||!L.collided)continue;
      reacted.add(L);L.trembled=true;L.targetRot=0; /* contacted: stop leaning */
      if(!L.air)jump(L,R(90,150)*Math.max(s,.82));
    }
    if(p>=1)break;
    await sleep(16);
  }
  drawHook(-dir*200,yankY,0,dir,0);hookBody=null;
  await until(()=>incoming.every(L=>!L.air),900);
  await sleep(R(200,300)+PARAMS.furnaceDelay); /* trembling, then the glow */

  /* 7 — incinerator glow offstage; non-tremblers may jump from the light
         and tremble, tremblers slump, then all stand up straight */
  const wasTrembled=incoming.map(L=>L.trembled);
  const dark=stage.querySelector('.dark');
  dark.style.background=dir>0
    ?'linear-gradient(90deg,rgba(5,2,0,.88) 0%,rgba(5,2,0,.72) 55%,rgba(20,6,0,.25) 82%,transparent 100%)'
    :'linear-gradient(270deg,rgba(5,2,0,.88) 0%,rgba(5,2,0,.72) 55%,rgba(20,6,0,.25) 82%,transparent 100%)';
  stage.classList.add('furnace');
  const glowT0=performance.now(),glowDur=PARAMS.furnaceDuration;
  let glowReacted=false,glowReacted2=false;
  while(true){
    const p=clamp((performance.now()-glowT0)*speedFactor/glowDur,0,1);
    /* whimsy 100: glow dips then flares; otherwise one smooth burn */
    const env=(p<.3?p/.3:p<.72?1:1-(p-.72)/.28)*((W100&&p>.54&&p<.62)?.3:1);
    const flick=.68+Math.random()*.5; /* furnace flicker */
    dark.style.opacity=String(clamp(env*.38*PARAMS.furnaceBrightness,0,.45));
    glow.style.opacity=String(clamp(env*flick*PARAMS.furnaceBrightness,0,.8));
    glow.style.transform='scaleX('+(1+Math.random()*.05)+')';
    glowTop.style.opacity=String(clamp(env*flick*.4*PARAMS.furnaceBrightness,0,.34));
    if(!glowReacted&&p>=.36){
      glowReacted=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&Math.random()<.68){
          jump(L,R(205,335)*Math.max(s,.82));L.tremble=R(2.4,4.9)*PARAMS.tremble;
          L.vrot+=R(-100,100)*PARAMS.spinFactor;
        }else if(wasTrembled[k]){
          L.targetYOff=R(3.5,6);L.targetSy=.87;L.targetRot=R(-5.5,5.5);
        }
      });
    }
    if(W100&&!glowReacted2&&p>=.66){ /* the flare catches a few more */
      glowReacted2=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&!L.air&&Math.random()<.45){
          jump(L,R(150,240)*Math.max(s,.82));
          L.tremble=Math.max(L.tremble,R(1.8,3.6)*PARAMS.tremble);
          L.vrot+=R(-80,80)*PARAMS.spinFactor;
        }else if(wasTrembled[k]){
          L.targetYOff=R(5,7.5);L.targetSy=.84; /* slump deeper */
        }
      });
    }
    if(p>=1)break;
    await sleep(30);
  }
  glow.style.opacity=0;glowTop.style.opacity=0;dark.style.opacity=0;stage.classList.remove('furnace');
  await until(()=>incoming.every(L=>!L.air),900);
  await sleep(260); /* slump / tremble holds a beat */
  fitPlank(incoming,true);
  collideGroups=[]; /* scripted settle back to the word */
  const settleFrom=incoming.map(L=>L.x),settleT0=performance.now();
  incoming.forEach(L=>{
    L.targetRot=0;L.targetSx=1;L.targetSy=1;L.targetYOff=0;
    L.floorY=0;L.mirrorTarget=1;L.el.style.zIndex='';
  });
  while(true){
    const p=clamp((performance.now()-settleT0)*speedFactor/360,0,1);
    const e=p*p*(3-2*p);
    incoming.forEach((L,k)=>{L.x=settleFrom[k]*(1-e);L.y*=1-e;});
    if(p>=1)break;
    await sleep(16);
  }
  incoming.forEach(L=>{L.x=0;L.y=0;L.vx=0;L.vy=0;L.air=false;L.rot=0;L.targetRot=0;L.sx=1;L.sy=1;L.hookLocal=null;draw(L);});
  incoming[0].layer.style.zIndex=3;
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  renderDots();
  busy=false;ff=false;readParams();
}
/* --- grouped parameter controls with tap-tooltips -----------------------
   Built from DEFS so controls, data-* attributes and tooltips can never
   drift apart. Tap a parameter name for its tooltip (what it does,
   range, default); tap elsewhere or the x to dismiss. */
function buildParams(){
  const host=document.querySelector('.params');
  if(!host)return;
  const tip=document.createElement('div');
  tip.className='tip';tip.setAttribute('role','tooltip');tip.hidden=true;
  document.body.appendChild(tip);
  const hideTip=()=>{tip.hidden=true;};
  document.addEventListener('click',e=>{
    if(!tip.hidden&&!tip.contains(e.target))hideTip();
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
    const grid=document.createElement('div');
    grid.className='pgrid';
    det.appendChild(grid);
    for(const d of DEFS.filter(x=>x[0]===g)){
      const k=d[1];
      const wrap=document.createElement('div');
      wrap.className='param'+((k==='titles'||k==='dotStyle')?' wide':'');
      const head=document.createElement('div');head.className='phead';
      const name=document.createElement('button');
      name.type='button';name.className='pname';name.textContent=d[2];
      name.setAttribute('aria-label',d[2]+' — what does this do?');
      name.addEventListener('click',e=>{
        e.stopPropagation();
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
      const fmtOut=()=>{out.textContent=(k==='fontSize'&&+inp.value===0)?'auto':inp.value+(d[7]?' '+d[7]:'');};
      if(k==='fontSize')fmtOut();
      inp.addEventListener('input',()=>{
        if(k==='fontSize'){const v=+inp.value; /* 1-13px is useless: snap to auto or 14 */
          if(v>0&&v<14)inp.value=v<7?0:14;}
        root.dataset[k]=inp.type==='checkbox'?(inp.checked?'1':'0'):inp.value;
        readParams();
        if(inp.type==='checkbox')out.textContent=inp.checked?'on':'off';
        else if(k!=='titles')fmtOut();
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

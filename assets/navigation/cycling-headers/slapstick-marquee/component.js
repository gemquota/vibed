/* Slapstick Marquee — cycling header / page switcher.
   Procedural physics choreography (Three Stooges), all randomised:
   1. The exit-side end letter (rightmost going next) steps to the end of
      a platform barely longer than the word, peers down, false-starts
      (backs up a pace, head-shake, re-approaches, peers again) and steps off:
      a barely-any-height 7px drop to the bottom of the line area (the
      ground line sits 7px under the plank), no hop up. Pacing is slow;
      customise via data-speed / data-tremble / data-furnace-brightness /
      data-furnace-distance / data-speedup / data-platform-height /
      data-platform-width / data-whimsy on the root (demo sliders wire
      these), plus data-show-platform / data-show-tpusher / data-show-hook
      visibility toggles. Clicking again mid-sequence speeds it up by
      data-speedup (modest by default). Whimsy stretches everything
      longer and more theatrical/complex.
   2. Slow bumble forward: bouncing gait, alternating tilt.
   3. Runs to the exit end of the line, mirrors around, leans back then
      forward yelling three times (one plain ! above its head, no
      circle, flashing once per yell; the letter shakes in
      time); the others jump in time and tremble, and at each yell a
      random ~33% of them run along the platform to its end — hopping
      over letters still standing in the way, some peering down first —
      step off the same 7px and run for the exit end.
   4. Followers walk slightly faster immediately, gaining speed as they
      near the leader, who turns back around after the third yell and
      continues slightly slower. Actual collisions throughout: every
      letter is an AABB body (positional de-penetration + impulse,
      restitution, friction, spin, squash), so the traffic pileup is
      bodies hitting bodies, not a scripted stop.
   5. After a double-take, a pop-out and a domino ripple through the
      pileup (and one incoming letter arriving backwards), a vaudeville
      hook lowers around the jumble near the exit side, squishes it
      together, survives a struggle beat and drags it offscreen — capped
      contact impulse and an eased drag, letters removed only once they
      have actually left the stage: the hook never wipes them out. The hook collides
      as its drawn stroke: capsule segments along the arm and curve,
      swept between poses so fast moves cannot tunnel through letters;
      captured letters are held in the scoop by a spring while the
      curve's back shoves them off. Simultaneously the next title is
      slowly pushed in, squished together, upright but leaning back with
      heels dug in, arriving just before the hook comes out.
   6. The hook yanks back across the new title; letters react only
      when the hook stroke actually contacts them (impulse, spin,
      squash, tremble from the contact normal and hook velocity).
   7. A faint furnace glow shines in from offscreen where the old letters
      went, from a vertical region only as tall as the character row,
      reaching data-furnace-distance of the stage width:
      the glow dips then flares; letters that did not tremble may jump
      from the light and tremble (twice, if the flare catches them);
      letters that did tremble slump, then everyone stands up straight.
   Clicking an arrow mid-sequence fast-forwards it. Reduced motion: swap. */
const PAGES=['OVERVIEW','COMPONENTS','PLAYGROUND','SETTINGS'];
let i=0,busy=false,ff=false;
const PARAMS={speed:.85,tremble:1,glow:.45,furnaceDistance:.45,speedup:2.5,platformHeight:7,platformWidth:.5,whimsy:0,showPlatform:1,showTpusher:1,showHook:1};
let speedFactor=PARAMS.speed;
const root=document.querySelector('.cyc');
const stage=root.querySelector('.stage'),dots=root.nextElementSibling;
const prevBtn=root.querySelector('.prev'),nextBtn=root.querySelector('.next');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function readParams(){
  const num=(v,f)=>{const n=parseFloat(v);return isNaN(n)?f:n;};
  PARAMS.speed=clamp(num(root.dataset.speed,.85),.15,2.5);
  PARAMS.tremble=clamp(num(root.dataset.tremble,1),0,2.5);
  PARAMS.glow=clamp(num(root.dataset.furnaceBrightness,num(root.dataset.glow,.45)),0,1.5);
  PARAMS.furnaceDistance=clamp(num(root.dataset.furnaceDistance,.45),.05,1.2);
  PARAMS.speedup=clamp(num(root.dataset.speedup,2.5),1,6);
  PARAMS.platformHeight=clamp(num(root.dataset.platformHeight,7),0,36);
  PARAMS.platformWidth=clamp(num(root.dataset.platformWidth,.5),0,1); /* extra per side, in chars: 0=same as letters, 1=one char */
  PARAMS.whimsy=clamp(Math.round(num(root.dataset.whimsy,0)/20)*20,0,100); /* notches 0/20/40/60/80/100 */
  PARAMS.showPlatform=root.dataset.showPlatform==='0'?0:1;
  PARAMS.showTpusher=root.dataset.showTpusher==='0'?0:1;
  PARAMS.showHook=root.dataset.showHook==='0'?0:1;
  GROUND=PARAMS.platformHeight;
  stage.classList.toggle('no-platform',!PARAMS.showPlatform);
  stage.classList.toggle('no-tpusher',!PARAMS.showTpusher);
  stage.classList.toggle('no-hook',!PARAMS.showHook);
  /* whimsy: longer + more theatrical */
  speedFactor=PARAMS.speed/(1+0.35*(PARAMS.whimsy/100))*(ff?PARAMS.speedup:1);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms/speedFactor));
async function until(cond,timeout){const t0=performance.now();
  while(!cond()&&performance.now()-t0<timeout/speedFactor)await sleep(16);}
let letters=[],oldGroup=[],collideGroups=[],leaderHit=false,lastT=0,leaderRef=null,leaderBraced=false,leaderUMax=1e9,busySince=0,dragStarted=false;
let hookBody=null,currentPlankHalf=0; /* hookBody: swept stroke-capsule collider */
let GROUND=7; /* platform height param: barely any height by default */
function stageW(){return stage.clientWidth;}
function platformY(){return stage.clientHeight-62;}
function makeLayer(word,z){
  const layer=document.createElement('div');layer.className='layer';layer.style.zIndex=z;
  layer.innerHTML=[...word].map(c=>'<span class="ch">'+(c===' '?'&nbsp;':c)+'</span>').join('');
  stage.appendChild(layer);
  const els=[...layer.querySelectorAll('.ch')];
  const sr=stage.getBoundingClientRect();
  return els.map((el,k)=>{
    const r=el.getBoundingClientRect();
    return {el,layer,idx:k,baseCx:r.left+r.width/2-(sr.left+sr.width/2),w:r.width,h:r.height,
      x:0,y:0,yOff:0,targetYOff:0,vx:0,vy:0,rot:0,vrot:0,targetRot:0,hopY:0,
      sx:1,sy:1,vsx:0,vsy:0,targetSx:1,targetSy:1,mirror:1,mirrorTarget:1,
      floorY:0,air:false,walking:false,desired:0,cap:0,accel:160,
      gait:R(0,6.28),gaitHz:R(1.9,2.6),hop:R(3,5.5),tilt:R(5,8.5),
      tremble:0,trembled:false,collided:false,pileHit:false,ducked:false,
      lastHit:0,hookLocal:null};
  });
}
function renderStatic(){
  stage.innerHTML='<div class="dark"></div><div class="glow"></div><div class="plank"></div><div class="ground"></div>'
    +'<div class="hook"><svg viewBox="0 0 240 140" width="240" height="140" aria-hidden="true">'
    +'<path d="M238 34 H96 a38 38 0 1 0 38 38" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round"/></svg></div>'
    +'<div class="glow glowtop"></div><div class="tee"></div><div class="yell"></div>';
  letters=makeLayer(PAGES[i],3);oldGroup=letters;collideGroups=[];hookBody=null;fitPlank(letters);
  const groundEl=stage.querySelector('.ground');
  if(groundEl)groundEl.style.top=(platformY()+GROUND)+'px';
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
}
function fitPlank(group,animate){ /* platform barely longer than the word */
  const W=stageW();if(!W||!group.length)return;
  const charW=group.reduce((a,L)=>a+L.w,0)/group.length;
  const half=Math.max(...group.map(L=>Math.abs(L.baseCx)+L.w/2))+PARAMS.platformWidth*charW;
  currentPlankHalf=half;
  const plank=stage.querySelector('.plank');
  if(!animate)plank.style.transition='none';
  plank.style.left='50%';plank.style.right='auto';plank.style.width=(half*2)+'px';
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
  const hop=(L.walking&&!L.air)?-Math.abs(Math.sin(L.gait))*L.hop*clamp(speed/55,.4,1.25):0;
  L.hopY=hop;
  const tilt=(L.walking&&!L.air)?Math.sin(L.gait)*L.tilt*clamp(speed/55,.3,1.2):0;
  const tr=L.tremble>.02?R(-1,1)*L.tremble:0;
  const trY=L.tremble>.02?R(-.6,.6)*L.tremble:0;
  const trR=L.tremble>.02?R(-1,1)*L.tremble*1.6:0;
  L.el.style.transform='translate('+(L.x+tr)+'px,'+(L.y+L.yOff+hop+trY)+'px) rotate('
    +(L.rot+tilt+trR)+'deg) scale('+(L.mirror*L.sx)+','+L.sy+')';
}
function jump(L,v){if(!L.air){L.air=true;L.vy=-v;L.trembled=true;}}
function stepOff(L,dir,vx){ /* barely any height: step off, fall GROUND px, no hop up */
  L.floorY=GROUND;L.air=true;L.vy=R(0,16);L.vx=dir*vx;
}
function step(L,dt,dir){
  /* pushed or walked past the plank end while standing on it: fall the 7px */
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
    L.gait+=dt*6.283*L.gaitHz*(.45+Math.abs(L.vx)/75);
  }else if(!L.air){
    L.vx*=Math.exp(-7*dt);
  }
  L.x+=L.vx*dt;
  if(L.air){
    L.vy+=1600*dt;L.y+=L.vy*dt;
    if(L.y>=L.floorY&&L.vy>0){
      L.y=L.floorY;
      if(L.vy>330){L.vy=-L.vy*R(.18,.3);L.vsy-=2.2;dust(L,2);}
      else{L.air=false;L.vsy-=clamp(L.vy/90,1,3.4);L.vsx+=clamp(L.vy/130,.7,2.4);
        dust(L,L.vy>190?3:1);L.vy=0;}
    }
  }
  /* springs: rotation, squash, slump offset, mirror flip */
  L.vrot+=((L.targetRot-L.rot)*150-L.vrot*15)*dt;L.rot+=L.vrot*dt;
  L.vsy+=((L.targetSy-L.sy)*230-L.vsy*17)*dt;L.sy=clamp(L.sy+L.vsy*dt,.6,1.3);
  L.vsx+=((L.targetSx-L.sx)*230-L.vsx*17)*dt;L.sx=clamp(L.sx+L.vsx*dt,.55,1.35);
  L.yOff+=(L.targetYOff-L.yOff)*Math.min(1,dt*7);
  L.mirror+=(L.mirrorTarget-L.mirror)*Math.min(1,dt*9);
  if(Math.abs(L.mirrorTarget-L.mirror)<.02)L.mirror=L.mirrorTarget;
  L.tremble*=Math.exp(-3.2*dt/Math.max(.05,PARAMS.tremble));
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
  if(L===leaderRef&&(leaderBraced||uPos(L,dir)>=leaderUMax-2))return .16;
  return (L.walking||L.air)?1:.8;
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
  if(impact<=30)return;
  a.collided=b.collided=true;
  if(a.floorY===GROUND&&b.floorY===GROUND){a.pileHit=b.pileHit=true;}
  const leader=a===leaderRef?a:(b===leaderRef?b:null);
  const other=leader===a?b:a;
  if(leader&&other&&other.floorY===GROUND&&impact>35&&!leaderBraced&&!leaderHit){
    leaderHit=true;leader.walking=false;leader.desired=0;
    leader.mirrorTarget=-1;leader.targetRot=dir*R(6,10);
  }
}
function collideLetters(group,dir){
  for(let iter=0;iter<4;iter++){
    for(let a=0;a<group.length;a++)for(let b=a+1;b<group.length;b++){
      const A=group[a],B=group[b];
      const dx=wx(B)-wx(A),dy=cy(B)-cy(A);
      const overlapX=(A.w*A.sx+B.w*B.sx)*.44-Math.abs(dx);
      const overlapY=(A.h*A.sy+B.h*B.sy)*.46-Math.abs(dy);
      if(overlapX<=0||overlapY<=0)continue;
      const invA=invMass(A,dir),invB=invMass(B,dir),invSum=invA+invB;
      if(overlapX<overlapY){ /* horizontal contact */
        const nx=dx>=0?1:-1;
        A.x-=nx*overlapX*(invA/invSum);
        B.x+=nx*overlapX*(invB/invSum);
        const vn=(B.vx-A.vx)*nx;
        if(vn<0){
          const impact=-vn,e=impact>45?.22:0;
          const j=-(1+e)*vn/invSum;
          A.vx-=j*nx*invA;B.vx+=j*nx*invB;
          const jt=-(B.vy-A.vy)*.18/invSum; /* friction */
          A.vy-=jt*invA;B.vy+=jt*invB;
          if(A.vy<-70)A.air=true;
          if(B.vy<-70)B.air=true;
          const spin=(dy>=0?1:-1)*impact;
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
        A.y-=ny*overlapY*(invA/invSum);
        B.y+=ny*overlapY*(invB/invSum);
        for(const L of [A,B]){
          if(L.y>L.floorY)L.y=L.floorY;
          if(L.y<L.floorY-1&&!L.air){L.air=true;L.vy=Math.min(L.vy,-20);}
        }
        const vn=(B.vy-A.vy)*ny;
        if(vn<0){
          const impact=-vn,e=impact>60?.25:0;
          const j=-(1+e)*vn/invSum;
          A.vy-=j*ny*invA;B.vy+=j*ny*invB;
          if(A.vy<-70)A.air=true;
          if(B.vy<-70)B.air=true;
          const jt=-(B.vx-A.vx)*.25/invSum;
          A.vx-=jt*invA;B.vx+=jt*invB;
          A.vrot+=R(-90,90)*clamp(impact/160,.3,1.4);
          B.vrot+=R(-90,90)*clamp(impact/160,.3,1.4);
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
   the stroke normal and impulses it with the hook point's velocity
   (translation + rotation), plus friction, spin, squash and tremble.
   While dragging, captured letters are also spring-held in the scoop. */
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
function setHook(group,ox,oy,rot,dir,capture){
  const now=performance.now();
  const prev=(hookBody&&hookBody.group===group)?hookBody:{ox,oy,rot,t:now};
  const dt=(now-prev.t)/1000*speedFactor;
  hookBody={group,ox,oy,rot,dir,capture,t:now,
    prevOx:prev.ox,prevOy:prev.oy,prevRot:prev.rot,
    vx:dt>.003?clamp((ox-prev.ox)/dt,-3200,3200):0,
    vy:dt>.003?clamp((oy-prev.oy)/dt,-3200,3200):0,
    omega:dt>.003?clamp((rot-prev.rot)*Math.PI/180/dt,-14,14):0};
}
function captureHook(group,scale,spread){ /* remember where each letter sits in the scoop */
  if(!hookBody)return;
  const r=hookBody.rot*Math.PI/180,c=Math.cos(r),sn=Math.sin(r);
  /* spread: squish targets are evenly spaced by current order, so letters
     that landed folded over each other in the pileup get distinct slots
     in the scoop instead of springing to the same point */
  const rank=new Map();
  if(spread)[...group].sort((a,b)=>wx(a)-wx(b)).forEach((L,k)=>rank.set(L,k));
  const spacing=group.reduce((a,L)=>a+L.w,0)/group.length*.82;
  for(const L of group){
    const tx=spread?hookBody.ox+(rank.get(L)-(group.length-1)/2)*spacing:wx(L);
    const dx=tx-hookBody.ox,dy=cy(L)-hookBody.oy;
    L.hookLocal={x:hookBody.dir*(dx*c+dy*sn)*scale,y:(-dx*sn+dy*c)*scale};
  }
}
function hookCollide(dt){
  const hb=hookBody;if(!hb)return;
  if(hb.capture>0){ /* spring-hold captured letters in the scoop */
    for(const L of hb.group){
      if(!L.hookLocal)continue;
      const t=hookPoint([L.hookLocal.x,L.hookLocal.y],hb);
      const ax=clamp((t[0]-wx(L))*hb.capture-L.vx*11,-2800,2800);
      const ay=clamp((t[1]-cy(L))*hb.capture-L.vy*11,-2800,2800);
      L.vx=clamp(L.vx+ax*dt,-400,400); /* scoop travel speed bound */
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
    const cx=wx(L),cyy=cy(L),r=Math.min(L.w*.62,L.h*.52);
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
    const push=Math.min(best.pen,hb.capture>0?1.2:7); /* de-penetrate gently; captured letters are spring-held, not bulldozed */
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
      const impact=-vn,dvn=Math.min(-1.18*vn,290); /* capped transfer: the hook nudges, it never wipes letters out */
      L.vx+=dvn*best.nx;L.vy+=dvn*best.ny;
      const tx=-best.ny,ty=best.nx,vt=clamp(rvx*tx+rvy*ty,-320,320); /* friction */
      L.vx-=vt*tx*.3;L.vy-=vt*ty*.3;
      L.vrot+=vt*R(.25,.55)+R(-40,40);
      impactFx(L,Math.min(impact,320));
      L.vx=clamp(L.vx,-340,340);L.vy=clamp(L.vy,-430,430); /* hard bound: contact can never fling a letter */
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
    for(const L of letters)step(L,dt,physDir);
    hookCollide(dt);
    for(const g of collideGroups)collideLetters(g,physDir);
  }
  requestAnimationFrame(physics);
}
async function go(dir){
  if(busy){
    ff=true;readParams();return; /* click again: speed up by data-speedup */
  }
  i=(i+dir+PAGES.length)%PAGES.length;
  if(reduced){renderStatic();return;}
  ff=false;dragStarted=false;readParams();busy=true;busySince=performance.now();physDir=dir;leaderHit=false;leaderBraced=false;hookBody=null;
  /* no lockout: arrows stay live, a second click speeds up */
  const W=stageW(),s=clamp(W/520,.75,1.3);
  const old=letters;oldGroup=old;collideGroups=[old]; /* bodies collide from the first step */
  /* re-measure bases at rest so resize cannot stale the choreography */
  const sr=stage.getBoundingClientRect();
  for(const L of old){const r=L.el.getBoundingClientRect();
    L.baseCx=r.left+r.width/2-(sr.left+sr.width/2)-L.x;L.w=r.width;L.h=r.height;
    L.collided=false;L.pileHit=false;L.trembled=false;L.ducked=false;L.hookLocal=null;}
  const glow=stage.querySelector('.glow'),glowTop=stage.querySelector('.glowtop');
  const hook=stage.querySelector('.hook'),yell=stage.querySelector('.yell');
  for(const g of [glow,glowTop]){
    /* vertical region limited to the character row height, spilling
       furnaceDistance of the stage width in from offscreen */
    const rowH=(old[0]&&old[0].el.offsetHeight)||38; /* character row height */
    g.style.width=(PARAMS.furnaceDistance*100)+'%';
    g.style.top=(platformY()-rowH)+'px';g.style.height=rowH+'px';g.style.bottom='auto';
    g.style[dir>0?'right':'left']='0';g.style[dir>0?'left':'right']='auto';g.style.opacity=0;
  }
  const fade=dir>0?'270deg':'90deg';
  glow.style.background='linear-gradient('+fade+',rgba(255,214,140,.9) 0%,rgba(255,140,40,.55) 34%,rgba(255,90,0,.22) 62%,transparent 100%)';
  glowTop.style.background='linear-gradient('+fade+',rgba(255,190,110,.8) 0%,rgba(255,120,20,.3) 55%,transparent 100%)';
  stage.style.setProperty('--rim',(dir*3)+'px');
  const leader=old[dir>0?old.length-1:0],rest=old.filter(L=>L!==leader);leaderRef=leader;
  const uMax=W/2-84*s; /* pileup stops well on-screen: hook is needed */                  /* furthest the leader may bumble */
  leaderUMax=uMax;
  /* platform edge, exit side — always a visible step past the word end,
     even at phone width where the word already reaches the plank edge */
  const wordHalf=Math.max(...old.map(L=>Math.abs(L.baseCx)+L.w/2));
  const plankHalf=wordHalf+PARAMS.platformWidth*(old.reduce((a,L)=>a+L.w,0)/old.length);
  fitPlank(old);
  const groundEl=stage.querySelector('.ground');
  if(groundEl)groundEl.style.top=(platformY()+GROUND)+'px';
  const uEdge=clamp(plankHalf-6*s,0,uMax-30*s); /* right end of the line */
  const bumble=R(56,66)*s;              /* leader's slow walking speed */
  leader.el.style.zIndex=4;

  /* 1 — exit-side end letter steps to the platform edge, jumps down */
  leader.walking=true;leader.desired=clamp(W*.38,90,190);leader.accel=420*s;
  await until(()=>uPos(leader,dir)>=uEdge-4,4200);
  leader.walking=false;leader.desired=0;
  await until(()=>!leader.air,700);
  /* peer down over the edge — then a false start: backs up a pace,
     shakes itself, thinks better of it, re-approaches and peers again */
  leader.targetRot=dir*R(13,18);leader.targetYOff=5;leader.tremble=Math.max(leader.tremble,R(.8,1.6));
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
  leader.targetRot=dir*R(13,18);leader.targetYOff=5;leader.tremble=Math.max(leader.tremble,R(.8,1.6));
  await sleep(R(260,380));leader.targetRot=0;leader.targetYOff=0;
  leader.targetSy=.78;await sleep(130);leader.targetSy=1;
  stepOff(leader,dir,R(38,52)*s); /* barely any height: 7px step-off, no hop up */
  await until(()=>!leader.air,1100);
  await sleep(R(90,160));

  /* 2 — bumble to the exit end of the line, bouncing gait, alternating
         tilt; quicker while far, easing as the end approaches */
  leader.walking=true;leader.accel=170*s;
  const bumbleUntil=uMax-R(0,10)*s;
  await until(()=>{
    const dist=bumbleUntil-uPos(leader,dir);
    leader.desired=clamp(dist*.62,bumble,168*s);
    return dist<=3;
  },4200);
  leader.walking=false;leader.desired=0;
  await sleep(140);

  /* 3 — mirror around on the spot; lean back, then forward, yelling
         three times. Others jump in time and tremble; each yell sends a
         random ~33% of them walking from random places in the word. */
  leader.mirrorTarget=-1;
  await sleep(190);
  /* next title starts being pushed in during the yelling */
  const incoming=makeLayer(PAGES[i],2);
  letters=[...old,...incoming];
  const tee=stage.querySelector('.tee');
  const pushIn=(async()=>{
    const dur=R(4000,4400)*(0.85+0.3*(PARAMS.whimsy/100)),t0=performance.now();
    if(tee.getAnimations)tee.getAnimations().forEach(a=>a.cancel());
    tee.textContent=dir>0?'⊣':'⊢';tee.style.opacity='1';
    const startX=-dir*W*.68;
    for(const L of incoming){
      L.lean=R(6.5,10.5);L.tremble=R(.5,1.1);
    }
    while(true){
      const p=clamp((performance.now()-t0)*speedFactor/dur,0,1);
      const stick=p+Math.sin(p*Math.PI*5)*.011*(1-p); /* stick-slip skid */
      const e=stick*stick*(3-2*stick);
      incoming.forEach((L,k)=>{
        const pk=clamp(e*1.07-k*.008,0,1);
        const from=startX-dir*L.baseCx*.55;      /* bunched together */
        const to=-L.baseCx*.18;                  /* still squished */
        L.x=from+(to-from)*pk;
        L.sx=L.targetSx=.72+.28*pk;
        L.targetRot=-dir*L.lean*(1-pk*pk*pk);    /* heels dug in; stop leaning as it is pushed up into place */
        L.targetSy=.97;
        if(p<1&&Math.random()<.06)L.tremble=Math.max(L.tremble,R(.5,1.2));
      });
      const trail=incoming.reduce((m,L)=>dir>0?Math.min(m,L.baseCx+L.x-L.w/2):Math.max(m,L.baseCx+L.x+L.w/2),dir>0?1e9:-1e9);
      tee.style.left=(W/2+trail-dir*16-8)+'px';
      tee.style.top=(platformY()-30)+'px';
      if(p>=1)break;
      await sleep(16);
    }
    tee.animate([{opacity:1,transform:'translate(0,0)'},
      {opacity:0,transform:'translate('+(-dir*70)+'px,0)'}],
      {duration:420/speedFactor,easing:'ease-in',fill:'forwards'}); /* T retracts */
  })();
  /* three yells; at each, a random ~33% of the rest start walking */
  const shuffled=[...rest].sort(()=>Math.random()-.5);
  const waves=[[],[],[]];
  shuffled.forEach((L,k)=>waves[Math.min(2,Math.floor(k*3/Math.max(1,shuffled.length)))].push(L));
  const startFollower=async L=>{
    L.el.style.zIndex=4;
    L.baseSpeed=bumble*R(1.5,1.85);L.cap=R(270,310)*s;
    L.desired=L.baseSpeed;L.accel=300*s;L.walking=true; /* run along the platform, hopping over letters in the way */
    await until(()=>uPos(L,dir)>=uEdge-R(2,20)*s||dragStarted,5200);
    if(dragStarted)return;
    L.walking=false;L.desired=0;
    await until(()=>!L.air||dragStarted,900); /* land the last hop-over first */
    if(dragStarted)return;
    if(L.floorY===0&&Math.random()<clamp(.25+.55*(PARAMS.whimsy/100),0,.9)){ /* peer down, more with whimsy */
      L.targetRot=dir*R(13,19);L.targetYOff=5;L.tremble=Math.max(L.tremble,R(.8,1.8)*PARAMS.tremble);
      await sleep(R(280,460));L.targetRot=0;L.targetYOff=0;
    }
    if(dragStarted)return;
    if(L.floorY===0)stepOff(L,dir,R(46,76)*s); /* barely any height: 7px step-off */
    L.desired=R(205,265)*s;L.walking=true; /* run to the exit end of the line */
  };
  leaderBraced=true; /* early waves may pile into him mid-yell; he holds his ground */
  for(let y=0;y<3;y++){
    leader.targetRot=dir*R(10,15);leader.targetSy=1.07;   /* lean back */
    await sleep(R(220,300));
    leader.targetRot=-dir*R(14,19);leader.targetSx=1.12;  /* lean in, yell */
    yell.textContent='!';
    /* plain ! (no circle) just above the leader's head, toward the word */
    yell.style.left=(wx(leader)-dir*(leader.w/2+12)-3)+'px';
    yell.style.top=(platformY()+GROUND-leader.h-25)+'px';
    leader.tremble=Math.max(leader.tremble,R(1.4,2.2)*PARAMS.tremble*(0.7+0.6*(PARAMS.whimsy/100))); /* shake in time with the ! */
    yell.style.opacity='1';
    yell.animate([{opacity:1,transform:'translate(0,0) scale(1.15)',filter:'saturate(.45) brightness(1.25)'},
      {opacity:1,transform:'translate(1px,-1px) scale(1)',filter:'saturate(1) brightness(1)',offset:.5},
      {opacity:0,transform:'translate(0,0) scale(.95)',filter:'saturate(.4) brightness(1.3)'}],
      {duration:640/speedFactor,easing:'linear',fill:'forwards'}); /* once per yell, saturation/brightness pulse */
    rest.forEach((L,k)=>setTimeout(()=>{
      if(!L.walking&&!L.collided){jump(L,R(150,235)*Math.max(s,.82));}
      L.tremble=Math.max(L.tremble,R(2.4,5)*PARAMS.tremble);
      L.vrot+=R(-90,90);
    },(k*R(14,46))/speedFactor));
    await sleep(R(300,380));
    waves[y].forEach((L,k)=>setTimeout(()=>startFollower(L),(k*R(60,170))/speedFactor));
    leader.targetRot=0;leader.targetSx=1;leader.targetSy=1;
    await sleep(R(640,860)); /* longer beat between yells */
  }

  /* 4 — leader turns back around, continues slightly slower; followers
         gain speed as they close on him, until the traffic pileup. */
  /* double-take: leader glances back at the pileup-to-be before turning */
  leader.targetRot=dir*R(8,12);await sleep(200);
  leader.targetRot=-dir*R(6,10);leader.tremble=Math.max(leader.tremble,1.6*PARAMS.tremble);
  await sleep(220);leader.targetRot=0;
  leaderBraced=false;
  leader.mirrorTarget=1;
  if(!leaderHit){leader.walking=true;leader.desired=bumble*R(.76,.86);leader.accel=120*s;}
  rest.forEach(L=>{if(L.walking)L.baseSpeed=bumble*R(1.42,1.62);}); /* now gain in earnest */
  const pileT0=performance.now();
  await until(()=>{
    if(uPos(leader,dir)>=uMax&&leader.walking){leader.walking=false;leader.desired=0;}
    for(const L of rest){
      if(!L.walking)continue;
      const dist=uPos(leader,dir)-uPos(L,dir);
      L.desired=Math.min(L.cap,L.baseSpeed+Math.max(0,320*s-dist)*1.35);
    }
    return leaderHit&&rest.every(L=>L.pileHit); /* every follower has actually body-hit the pileup */
  },6800);
  await sleep(300); /* let the jumble settle, trembling */
  const pop=rest[Math.floor(Math.random()*rest.length)];
  if(pop){jump(pop,R(170,240));pop.vrot+=R(-220,220);} /* one pops out of the pile, lands back in */
  await sleep(300);
  /* domino ripple: a hop travels through the jumble, exit end first */
  [...old].sort((a,b)=>uPos(b,dir)-uPos(a,dir)).forEach((L,k)=>setTimeout(()=>{
    if(L!==pop&&!L.air)jump(L,R(105,165));
    L.vrot+=R(-80,80);L.tremble=Math.max(L.tremble,R(1,2)*PARAMS.tremble);
  },k*75/speedFactor));
  await sleep(300+old.length*45);
  await Promise.race([pushIn,sleep(3400)]); /* incoming arrives before hook */
  /* heel-dig shuffle: incoming letters settle one by one, still leaning;
     one of them arrived backwards, notices, and flips itself around */
  const backwards=incoming[Math.floor(Math.random()*incoming.length)];
  if(backwards)backwards.mirrorTarget=-1;
  incoming.forEach((L,k)=>setTimeout(()=>{
    L.tremble=Math.max(L.tremble,R(1.2,2.4)*PARAMS.tremble);L.vrot+=R(-70,70);
  },k*90/speedFactor));
  await sleep(320);
  if(backwards){
    backwards.mirrorTarget=1;jump(backwards,R(130,190));
    backwards.tremble=Math.max(backwards.tremble,R(1.8,3)*PARAMS.tremble);
    backwards.vrot+=R(-90,90);
  }
  await sleep(300);
  for(const L of old){L.walking=false;L.desired=0;}

  dragStarted=true;collideGroups=[old];
  /* 5 — hook slides in high from the exit side, lowers around the jumble
         (stroke capsules collide with perimeter letters as it wraps),
         squishes the group inside the scoop, then drags it offscreen:
         captured letters are spring-held while the curve's back shoves
         them along — contact, not a scripted translation. */
  const centroidU=old.reduce((sum,L)=>sum+uPos(L,dir),0)/old.length;
  const centroidX=dir*centroidU;
  const hookCx=W/2+centroidX,hookCy=platformY()+GROUND-18;
  hook.style.left=(hookCx-96)+'px';hook.style.top=(hookCy-72)+'px';hook.style.opacity=1;
  const hookIn=async()=>{
    const t0=performance.now(),dur=980;
    while(true){
      const p=clamp((performance.now()-t0)*speedFactor/dur,0,1);
      const xEase=1-Math.pow(1-clamp(p/.62,0,1),3);
      const off=dir*W*.62*(1-xEase);
      const yPhase=clamp((p-.5)/.5,0,1);
      const yEase=yPhase*yPhase*(3-2*yPhase);
      const yOff=-104*(1-yEase); /* in well above the letters, then down around the group */
      const rot=dir*(24-32*(xEase*.45+yEase*.55));
      hook.style.transform='translate('+off+'px,'+yOff+'px) rotate('+rot+'deg) scaleX('+dir+')';
      setHook(old,hookCx+off,hookCy+yOff,rot,dir,0);
      if(p>=1)break;
      await sleep(16);
    }
  };
  await hookIn();
  /* squish the group together inside the hook (spring + body collisions) */
  captureHook(old,.8,true);
  old.forEach(L=>{L.targetSx*=.82;L.targetRot+=R(-9,9);L.tremble=Math.max(L.tremble,R(1,2.4));});
  const squishT0=performance.now();
  while(true){
    const p=clamp((performance.now()-squishT0)*speedFactor/560,0,1);
    setHook(old,hookCx,hookCy,-dir*8,dir,40+95*p); /* capture spring ramps in, no sudden yank */
    if(p>=1)break;
    await sleep(16);
  }
  /* struggle beat: letters try to escape the scoop, fail */
  old.forEach(L=>{L.tremble=Math.max(L.tremble,R(2,4)*PARAMS.tremble);
    if(Math.random()<.6)jump(L,R(120,200));L.vrot+=R(-160,160);});
  await sleep(400);
  captureHook(old,1,true);
  const dragT0=performance.now(),dragDur=1800; /* eased drag off, tumbling — letters travel with the hook */
  let shift=0;
  while(true){
    const p=clamp((performance.now()-dragT0)*speedFactor/dragDur,0,1);
    const e=p*p*(3-2*p); /* gentle start and finish, no peak-speed removal */
    shift=dir*(W*1.12)*e;
    const rot=-dir*8-dir*22*e;
    old.forEach(L=>{
      L.targetRot+=dir*R(1.5,4.5);
      L.targetSx=1.1;
      if(Math.random()<.1)L.tremble=Math.max(L.tremble,R(.8,2));
    });
    hook.style.transform='translate('+shift+'px,0) rotate('+rot+'deg) scaleX('+dir+')';
    setHook(old,hookCx+shift,hookCy,rot,dir,165);
    if(p>=1)break;
    await sleep(16);
  }
  /* keep travelling until every letter has actually left the stage —
     the layer is never removed while letters are still visible */
  const exitT0=performance.now();
  while(old.some(L=>dir>0?wx(L)<W+26:wx(L)>-26)&&performance.now()-exitT0<1400/speedFactor){
    shift+=dir*3; /* keep travelling at drag pace, no racing ahead */
    hook.style.transform='translate('+shift+'px,0) rotate('+(-dir*30)+'deg) scaleX('+dir+')';
    setHook(old,hookCx+shift,hookCy,-dir*30,dir,160);
    await sleep(16);
  }
  hookBody=null;
  old[0].layer.remove();letters=incoming;oldGroup=incoming;collideGroups=[incoming];
  await sleep(130);

  /* 6 — hook yanks back across the new title; letters react only when
         the swept hook stroke actually contacts them */
  const yankY=platformY()-24; /* grazes across the tops */
  hook.style.top=(yankY-72)+'px';
  const reacted=new Set();
  incoming.forEach(L=>{L.collided=false;L.hookLocal=null;});
  const yankT0=performance.now(),yankDur=1100;
  while(true){
    const p=clamp((performance.now()-yankT0)*speedFactor/yankDur,0,1);
    const e=p*p*(3-2*p);
    const hookU=(W/2+90)-(W+260)*e; /* u-coordinate, exit side to far side */
    const hookX=dir*hookU;
    const rot=-dir*(10+64*e);
    hook.style.left=(W/2+hookX-96)+'px';
    hook.style.transform='rotate('+rot+'deg) scaleX('+dir+')';
    hook.style.opacity=p>.92?String(1-(p-.92)/.08):'1';
    setHook(incoming,W/2+hookX,yankY,rot,dir,0);
    for(const L of incoming){
      if(reacted.has(L)||!L.collided)continue;
      reacted.add(L);L.trembled=true;L.targetRot=0; /* contacted: pushed up, stop leaning */
      if(!L.air)jump(L,R(95,155)*Math.max(s,.82)); /* slight hop from the contact */
    }
    if(p>=1)break;
    await sleep(16);
  }
  hook.style.opacity=0;hookBody=null;
  await until(()=>incoming.every(L=>!L.air),900);
  await sleep(R(200,300)); /* some are still trembling */

  /* 7 — incinerator glow offstage; non-tremblers may jump from the light
         and tremble, tremblers slump, then all stand up straight */
  const wasTrembled=incoming.map(L=>L.trembled);
  const dark=stage.querySelector('.dark');
  dark.style.background=dir>0
    ?'linear-gradient(90deg,rgba(5,2,0,.88) 0%,rgba(5,2,0,.72) 55%,rgba(20,6,0,.25) 82%,transparent 100%)'
    :'linear-gradient(270deg,rgba(5,2,0,.88) 0%,rgba(5,2,0,.72) 55%,rgba(20,6,0,.25) 82%,transparent 100%)';
  stage.classList.add('furnace');
  const glowT0=performance.now(),glowDur=1500;let glowReacted=false,glowReacted2=false;
  while(true){
    const p=clamp((performance.now()-glowT0)*speedFactor/glowDur,0,1);
    const env=(p<.3?p/.3:p<.72?1:1-(p-.72)/.28)*((p>.54&&p<.62)?.3:1); /* dip, then flare */
    const flick=.68+Math.random()*.5; /* furnace flicker */
    dark.style.opacity=String(clamp(env*.3*PARAMS.glow,0,.35));
    glow.style.opacity=String(clamp(env*flick*PARAMS.glow,0,.62)); /* much fainter */
    glow.style.transform='scaleX('+(1+Math.random()*.05)+')';
    glowTop.style.opacity=String(clamp(env*flick*.35*PARAMS.glow,0,.22));
    if(!glowReacted&&p>=.36){
      glowReacted=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&Math.random()<.68){
          jump(L,R(205,335)*Math.max(s,.82));L.tremble=R(2.4,4.9);L.vrot+=R(-100,100);
        }else if(wasTrembled[k]){
          L.targetYOff=R(3.5,6);L.targetSy=.87;L.targetRot=R(-5.5,5.5);
        }
      });
    }
    if(!glowReacted2&&p>=.66){ /* the flare catches a few more */
      glowReacted2=true;
      incoming.forEach((L,k)=>{
        if(!wasTrembled[k]&&!L.air&&Math.random()<.45){
          jump(L,R(150,240)*Math.max(s,.82));L.tremble=Math.max(L.tremble,R(1.8,3.6));L.vrot+=R(-80,80);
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
  collideGroups=[]; /* scripted settle back to the word: no body solver fighting it */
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
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
  busy=false;ff=false;readParams();
}
readParams();renderStatic();
document.querySelectorAll('[data-param]').forEach(inp=>{
  inp.addEventListener('input',()=>{
    root.dataset[inp.dataset.param]=inp.type==='checkbox'?(inp.checked?'1':'0'):inp.value;
    readParams();if(!busy)renderStatic();
    const out=inp.parentElement.querySelector('output');if(out)out.textContent=inp.value;});
});
requestAnimationFrame(t=>{lastT=t;physics(t);});
let resizeT=0;
addEventListener('resize',()=>{clearTimeout(resizeT);
  resizeT=setTimeout(()=>{if(!busy)renderStatic();},180);});
prevBtn.onclick=()=>go(-1);
nextBtn.onclick=()=>go(1);

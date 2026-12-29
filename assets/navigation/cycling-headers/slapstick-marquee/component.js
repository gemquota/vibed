/* Slapstick Marquee — cycling header / page switcher.
   Procedural physics choreography (Three Stooges), all randomised:
   1. First letter steps over the others to the platform edge, jumps down.
   2. Slow bumble forward: bouncing gait, alternating tilt.
   3. Stops, mirrors around on the spot, leans back then forward yelling;
      the others jump in time and tremble (physics + random variation).
   4. Followers repeat the walk — jump down in word order, slightly faster
      immediately, gaining speed as they near the leader, who turns back
      around and continues slightly slower. Traffic-pileup collisions:
      second into leader, third into second, and so on.
   5. A vaudeville hook wraps the jumble near the exit side, squishes it
      together and drags it offscreen. Simultaneously the next title is
      slowly pushed in, squished together, upright but leaning back with
      heels dug in, arriving just before the hook comes out.
   6. The hook yanks back across the new title; letters react with
      variable jumps and trembles as it collides with them.
   7. An incinerator glow flares offstage where the old letters went:
      letters that did not tremble may jump from the light and tremble;
      letters that did tremble slump, then everyone stands up straight.
   Clicking an arrow mid-sequence fast-forwards it. Reduced motion: swap. */
const PAGES=['OVERVIEW','COMPONENTS','PLAYGROUND','SETTINGS'];
let i=0,busy=false,speedFactor=1;
const root=document.currentScript.previousElementSibling;
const stage=root.querySelector('.stage'),dots=root.nextElementSibling;
const prevBtn=root.querySelector('.prev'),nextBtn=root.querySelector('.next');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sleep=ms=>new Promise(r=>setTimeout(r,ms/speedFactor));
async function until(cond,timeout){const t0=performance.now();
  while(!cond()&&performance.now()-t0<timeout/speedFactor)await sleep(16);}
let letters=[],oldGroup=[],collisionsOn=false,leaderHit=false,lastT=0;
const GROUND=36; /* px below platform surface */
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
    return {el,layer,idx:k,baseCx:r.left+r.width/2-(sr.left+sr.width/2),w:r.width,
      x:0,y:0,yOff:0,targetYOff:0,vx:0,vy:0,rot:0,vrot:0,targetRot:0,
      sx:1,sy:1,vsx:0,vsy:0,targetSx:1,targetSy:1,mirror:1,mirrorTarget:1,
      floorY:0,air:false,walking:false,desired:0,cap:0,accel:160,
      gait:R(0,6.28),gaitHz:R(1.9,2.6),hop:R(3,5.5),tilt:R(5,8.5),
      tremble:0,trembled:false,collided:false,ducked:false};
  });
}
function renderStatic(){
  stage.innerHTML='<div class="glow"></div><div class="plank"></div><div class="ground"></div>'
    +'<div class="hook"><svg viewBox="0 0 240 140" width="240" height="140" aria-hidden="true">'
    +'<path d="M238 34 H96 a38 38 0 1 0 38 38" fill="none" stroke="#111" stroke-width="9" stroke-linecap="round"/></svg></div>'
    +'<div class="glow glowtop"></div><div class="yell"></div>';
  letters=makeLayer(PAGES[i],3);oldGroup=letters;
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
}
function wx(L){return stageW()/2+L.baseCx+L.x;}
function uPos(L,dir){return dir*(L.baseCx+L.x);} /* coordinate toward exit */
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
  const tilt=(L.walking&&!L.air)?Math.sin(L.gait)*L.tilt*clamp(speed/55,.3,1.2):0;
  const tr=L.tremble>.02?R(-1,1)*L.tremble:0;
  const trY=L.tremble>.02?R(-.6,.6)*L.tremble:0;
  const trR=L.tremble>.02?R(-1,1)*L.tremble*1.6:0;
  L.el.style.transform='translate('+(L.x+tr)+'px,'+(L.y+L.yOff+hop+trY)+'px) rotate('
    +(L.rot+tilt+trR)+'deg) scale('+(L.mirror*L.sx)+','+L.sy+')';
}
function jump(L,v){if(!L.air){L.air=true;L.vy=-v;L.trembled=true;}}
function step(L,dt,dir){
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
      else{L.air=false;L.vy=0;L.vsy-=3.4;L.vsx+=2.4;dust(L,3);}
    }
  }
  /* springs: rotation, squash, slump offset, mirror flip */
  L.vrot+=((L.targetRot-L.rot)*150-L.vrot*15)*dt;L.rot+=L.vrot*dt;
  L.vsy+=((L.targetSy-L.sy)*230-L.vsy*17)*dt;L.sy+=L.vsy*dt;
  L.vsx+=((L.targetSx-L.sx)*230-L.vsx*17)*dt;L.sx+=L.vsx*dt;
  L.yOff+=(L.targetYOff-L.yOff)*Math.min(1,dt*7);
  L.mirror+=(L.mirrorTarget-L.mirror)*Math.min(1,dt*9);
  if(Math.abs(L.mirrorTarget-L.mirror)<.02)L.mirror=L.mirrorTarget;
  L.tremble*=Math.exp(-3.2*dt);
  draw(L);
}
function collide(dir){
  if(!collisionsOn)return;
  const sorted=[...oldGroup].sort((a,b)=>uPos(b,dir)-uPos(a,dir));
  for(let k=1;k<sorted.length;k++){
    const ahead=sorted[k-1],behind=sorted[k];
    if(ahead.air||behind.air)continue;
    if(Math.abs(ahead.y-behind.y)>14)continue;
    const gap=uPos(ahead,dir)-uPos(behind,dir);
    const minGap=(ahead.w+behind.w)/2*.92;
    if(gap>=minGap)continue;
    const overlap=minGap-gap;
    behind.x-=dir*overlap*.72;ahead.x+=dir*overlap*.28;
    const impact=dir*(behind.vx-ahead.vx);
    if(impact>6){
      behind.collided=true;
      behind.vx=dir*(dir*ahead.vx*.5-impact*R(.08,.2));
      ahead.vx+=dir*impact*R(.3,.45);
      behind.vrot+=R(-260,260);ahead.vrot+=R(-170,170);
      behind.vsy-=R(1.6,3);ahead.vsy-=R(1,2.2);
      behind.tremble=Math.max(behind.tremble,R(1.4,3));
      if(impact>95&&Math.random()<.5)jump(behind,impact*R(.9,1.5));
      dust(behind,2);
      if(ahead===oldGroup[0]&&!leaderHit){
        leaderHit=true;ahead.walking=false;ahead.desired=0;
        ahead.mirrorTarget=-1;ahead.targetRot=dir*R(6,10);
        ahead.tremble=Math.max(ahead.tremble,R(2,3.6));
      }
    }
  }
}
let physDir=1;
function physics(t){
  const raw=Math.min(.033,(t-lastT)/1000||.016);lastT=t;
  let dt=raw*speedFactor;
  const n=Math.max(1,Math.ceil(dt/.0167));dt/=n;
  for(let s=0;s<n;s++){
    for(const L of letters)step(L,dt,physDir);
    collide(physDir);
  }
  requestAnimationFrame(physics);
}
async function go(dir){
  if(busy){speedFactor=3;return;}
  i=(i+dir+PAGES.length)%PAGES.length;
  if(reduced){renderStatic();return;}
  busy=true;speedFactor=1;physDir=dir;leaderHit=false;collisionsOn=false;
  prevBtn.setAttribute('aria-disabled','true');nextBtn.setAttribute('aria-disabled','true');
  const W=stageW(),s=clamp(W/520,.75,1.3);
  const old=letters;oldGroup=old;
  /* re-measure bases at rest so resize cannot stale the choreography */
  const sr=stage.getBoundingClientRect();
  for(const L of old){const r=L.el.getBoundingClientRect();
    L.baseCx=r.left+r.width/2-(sr.left+sr.width/2)-L.x;L.w=r.width;
    L.collided=false;L.trembled=false;L.ducked=false;}
  const glow=stage.querySelector('.glow'),glowTop=stage.querySelector('.glowtop');
  const hook=stage.querySelector('.hook'),yell=stage.querySelector('.yell');
  for(const g of [glow,glowTop]){
    g.style[dir>0?'right':'left']='-14%';g.style[dir>0?'left':'right']='auto';g.style.opacity=0;
  }
  const leader=old[0],rest=old.slice(1);
  const uEdge=W/2-92*s;                 /* platform edge, exit side */
  const uMax=W/2-24*s;                  /* furthest the leader may bumble */
  const bumble=R(56,66)*s;              /* leader's slow walking speed */
  leader.el.style.zIndex=4;

  /* 1 — first letter steps over the others to the edge, jumps down */
  leader.walking=true;leader.desired=clamp(W*.62,150,300);leader.accel=520*s;
  await until(()=>{
    for(const L of rest){
      if(!L.ducked&&Math.abs(uPos(leader,dir)-uPos(L,dir))<7){
        L.ducked=true;L.targetSy=.8;L.tremble=Math.max(L.tremble,R(.8,1.8));
        setTimeout(()=>{L.targetSy=1;},240/speedFactor);
        if(!leader.air)jump(leader,R(185,235)*Math.max(s,.8));
      }
    }
    return uPos(leader,dir)>=uEdge-4;
  },4200);
  leader.walking=false;leader.desired=0;
  await until(()=>!leader.air,700);
  leader.targetSy=.78;await sleep(150);leader.targetSy=1;
  leader.floorY=GROUND;leader.vx=dir*R(42,58)*s;jump(leader,R(255,320)*Math.max(s,.82));
  await until(()=>!leader.air,1100);
  await sleep(R(90,160));

  /* 2 — slow bumble forward, bouncing gait, alternating tilt */
  leader.walking=true;leader.desired=bumble;leader.accel=150*s;
  const bumbleUntil=Math.min(uMax,uPos(leader,dir)+R(40,54)*s);
  await until(()=>uPos(leader,dir)>=bumbleUntil,1500);
  leader.walking=false;leader.desired=0;
  await sleep(140);

  /* 3 — mirror around on the spot; lean back, then forward, yelling.
         The others jump in time and tremble, each varied. */
  leader.mirrorTarget=-1;
  await sleep(190);
  /* next title starts being pushed in during the yelling */
  const incoming=makeLayer(PAGES[i],2);
  letters=[...old,...incoming];
  const pushIn=(async()=>{
    const dur=R(4000,4400),t0=performance.now();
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
        L.sx=L.targetSx=.72+.09*pk;
        L.targetRot=-dir*L.lean*(.35+.65*pk);    /* heels dug in */
        L.targetSy=.97;
        if(p<1&&Math.random()<.06)L.tremble=Math.max(L.tremble,R(.5,1.2));
      });
      if(p>=1)break;
      await sleep(16);
    }
  })();
  for(let y=0;y<2;y++){
    leader.targetRot=dir*R(10,15);leader.targetSy=1.07;   /* lean back */
    await sleep(R(140,180));
    leader.targetRot=-dir*R(14,19);leader.targetSx=1.12;  /* lean in, yell */
    yell.textContent=dir>0?'(((':')))';
    yell.style.left=(wx(leader)-dir*44-14)+'px';
    yell.style.top=(platformY()+GROUND-42)+'px';
    yell.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1.25)',offset:.35},
      {opacity:0,transform:'scale(1.5)'}],{duration:430/speedFactor,easing:'ease-out'});
    rest.forEach((L,k)=>setTimeout(()=>{
      jump(L,R(235,385)*Math.max(s,.82));L.tremble=R(2.4,5);
      L.vrot+=R(-90,90);
    },(k*R(14,46))/speedFactor));
    await sleep(R(210,260));
    leader.targetRot=0;leader.targetSx=1;leader.targetSy=1;
    await sleep(R(80,120));
  }
  await until(()=>rest.every(L=>!L.air),900);

  /* 4 — leader turns back around, continues slightly slower; followers
         repeat the walk in word order, slightly faster immediately and
         gaining speed as they close on the leader, until the pileup. */
  leader.mirrorTarget=1;
  leader.walking=true;leader.desired=bumble*R(.76,.86);leader.accel=120*s;
  collisionsOn=true;
  rest.forEach((L,k)=>{
    L.el.style.zIndex=4;
    (async()=>{
      const prevFollower=k===0?leader:rest[k-1];
      await sleep(R(0,60));
      await until(()=>uPos(prevFollower,dir)>uPos(L,dir)+5,2800);
      L.targetSy=.8;await sleep(80);L.targetSy=1;
      L.floorY=GROUND;L.vx=dir*R(55,85)*s;
      jump(L,R(240,315)*Math.max(s,.82));
      L.baseSpeed=bumble*R(1.42,1.62);           /* slightly faster at once */
      L.cap=(300-k*7)*s;                          /* queue order preserved */
      L.desired=L.baseSpeed;L.accel=265*s;L.walking=true;
    })();
  });
  const pileT0=performance.now();
  await until(()=>{
    if(uPos(leader,dir)>=uMax&&leader.walking){leader.walking=false;leader.desired=0;}
    for(const L of rest){
      if(!L.walking)continue;
      const dist=uPos(leader,dir)-uPos(L,dir);
      L.desired=Math.min(L.cap,L.baseSpeed+Math.max(0,300*s-dist)*.95);
    }
    return rest.every(L=>L.collided);
  },4600);
  await sleep(260); /* let the jumble settle, trembling */
  await Promise.race([pushIn,sleep(2600)]); /* incoming arrives before hook */
  for(const L of old){L.walking=false;L.desired=0;}

  collisionsOn=false;
  /* 5 — hook wraps the jumble near the exit side, squishes, drags off */
  const centroidU=old.reduce((sum,L)=>sum+uPos(L,dir),0)/old.length;
  const centroidX=dir*centroidU;
  const hookCx=W/2+centroidX,hookCy=platformY()+GROUND-18;
  hook.style.left=(hookCx-96)+'px';hook.style.top=(hookCy-72)+'px';hook.style.opacity=1;
  const hookIn=async()=>{
    const t0=performance.now(),dur=420;
    while(true){
      const p=clamp((performance.now()-t0)*speedFactor/dur,0,1);
      const back=1+2.2*Math.pow(p-1,3)+1.2*Math.pow(p-1,2); /* overshoot */
      const off=dir*W*.62*(1-back);
      const rot=dir*(26-34*back);
      hook.style.transform='translate('+off+'px,'+(-34*(1-p))+'px) rotate('+rot+'deg) scaleX('+dir+')';
      if(p>=1)break;
      await sleep(16);
    }
  };
  await hookIn();
  /* squish the group together inside the hook */
  const fromX=old.map(L=>L.x);
  const squishT0=performance.now();
  while(true){
    const p=clamp((performance.now()-squishT0)*speedFactor/180,0,1);
    old.forEach((L,k)=>{
      const targetU=centroidU+(uPos(L,dir)-centroidU)*.6;
      const targetX=dir*targetU-L.baseCx;
      L.x=fromX[k]+(targetX-fromX[k])*p;
    });
    if(p>=1)break;
    await sleep(16);
  }
  old.forEach(L=>{L.targetSx*=.82;L.targetRot+=R(-9,9);L.tremble=Math.max(L.tremble,R(1,2.4));});
  await sleep(150);
  /* drag offscreen, tumbling, hook travelling with the group */
  const dragFrom=old.map(L=>L.x);
  const dragT0=performance.now(),dragDur=560;
  while(true){
    const p=clamp((performance.now()-dragT0)*speedFactor/dragDur,0,1);
    const shift=dir*(W*.85)*(p*p*(0.4+0.6*p));
    old.forEach((L,k)=>{
      L.x=dragFrom[k]+shift;
      L.targetRot+=dir*R(1.5,4.5);
      L.targetSx=1.1;
      if(Math.random()<.1)L.tremble=Math.max(L.tremble,R(.8,2));
    });
    hook.style.transform='translate('+shift+'px,0) rotate('+(-dir*8-dir*22*p)+'deg) scaleX('+dir+')';
    if(p>=1)break;
    await sleep(16);
  }
  old[0].layer.remove();collisionsOn=false;letters=incoming;oldGroup=incoming;
  await sleep(130);

  /* 6 — hook yanks back across the new title, colliding as it passes */
  const yankY=platformY()-18;
  hook.style.top=(yankY-72)+'px';
  const reacted=new Set();
  const yankT0=performance.now(),yankDur=520;
  while(true){
    const p=clamp((performance.now()-yankT0)*speedFactor/yankDur,0,1);
    const e=p*p;
    const hookU=(W/2+90)-(W+260)*e; /* u-coordinate, exit side to far side */
    const hookX=dir*hookU;
    hook.style.left=(W/2+hookX-96)+'px';
    hook.style.transform='rotate('+(-dir*(10+64*e))+'deg) scaleX('+dir+')';
    hook.style.opacity=p>.92?String(1-(p-.92)/.08):'1';
    for(const L of [...incoming].sort((a,b)=>uPos(b,dir)-uPos(a,dir))){
      if(reacted.has(L))continue;
      if(uPos(L,dir)>=hookU-6){
        reacted.add(L);L.trembled=true;
        if(Math.random()<.82){jump(L,R(175,325)*Math.max(s,.82));L.tremble=R(2,4.6);}
        else L.tremble=R(.9,2);
        L.vrot+=R(-120,120);
      }
    }
    if(p>=1)break;
    await sleep(16);
  }
  hook.style.opacity=0;
  await until(()=>incoming.every(L=>!L.air),900);
  await sleep(R(200,300)); /* some are still trembling */

  /* 7 — incinerator glow offstage; non-tremblers may jump from the light
         and tremble, tremblers slump, then all stand up straight */
  const wasTrembled=incoming.map(L=>L.trembled);
  const glowT0=performance.now(),glowDur=780;let glowReacted=false;
  while(true){
    const p=clamp((performance.now()-glowT0)*speedFactor/glowDur,0,1);
    const env=p<.32?p/.32:p<.68?1:1-(p-.68)/.32;
    const flick=.72+Math.random()*.4;
    glow.style.opacity=String(clamp(env*flick,0,.96));
    glow.style.transform='scaleX('+(1+Math.random()*.09)+')';
    glowTop.style.opacity=String(clamp(env*flick*.24,0,.3));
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
    if(p>=1)break;
    await sleep(30);
  }
  glow.style.opacity=0;glowTop.style.opacity=0;
  await until(()=>incoming.every(L=>!L.air),900);
  await sleep(260); /* slump / tremble holds a beat */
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
  incoming.forEach(L=>{L.x=0;L.y=0;L.vx=0;L.rot=0;L.targetRot=0;L.sx=1;L.sy=1;draw(L);});
  incoming[0].layer.style.zIndex=3;
  stage.dataset.state=PAGES[i];stage.setAttribute('aria-label',PAGES[i]);
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
  prevBtn.removeAttribute('aria-disabled');nextBtn.removeAttribute('aria-disabled');
  busy=false;speedFactor=1;
}
renderStatic();
requestAnimationFrame(t=>{lastT=t;physics(t);});
prevBtn.onclick=()=>go(-1);
nextBtn.onclick=()=>go(1);

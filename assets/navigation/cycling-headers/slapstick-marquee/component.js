/* Slapstick Marquee — cycling header / page switcher.
   Procedural physics choreography (Three Stooges): first letter steps to the
   platform edge, jumps down, bumbles with a bouncing alternating-tilt gait,
   stops, mirrors around, leans back/forward yelling; others jump + tremble
   in time (randomised), then walk slightly faster, accelerating as they close
   in; leader turns back slower; followers pile up with spring collisions;
   hook wraps/squishes/drags the jumble offscreen while the next title is
   pushed in squished, heels dug in, reacts to the hook yanking back, then an
   incinerator glow flares and survivors jump/tremble or slump, then stand. */
const PAGES=['OVERVIEW','COMPONENTS','PLAYGROUND','SETTINGS'];
let i=0,busy=false;
const root=document.currentScript.previousElementSibling;
const stage=root.querySelector('.stage'),dots=root.nextElementSibling;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=(a,b)=>a+Math.random()*(b-a);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let letters=[],raf=0,lastT=0;
function makeLayer(word){
  const layer=document.createElement('div');layer.className='layer';
  layer.innerHTML=[...word].map(c=>`<span class="ch">${c===' '?'&nbsp;':c}</span>`).join('');
  stage.appendChild(layer);
  return [...layer.querySelectorAll('.ch')].map(el=>({el,layer,x:0,y:0,vy:0,rot:0,mirror:1,
    sx:1,sy:1,floor:0,walk:0,speed:0,gait:R(0,6.28),gaitF:R(7.5,9.5),hop:R(3,5.5),tilt:R(5,8),
    tremble:0,trembled:false,air:false}));
}
function renderStatic(){
  stage.innerHTML='<div class="glow"></div><div class="hook">🪝</div>';
  letters=makeLayer(PAGES[i]);stage.dataset.state=PAGES[i];
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
}
function draw(L){
  const hop=L.walk?-Math.abs(Math.sin(L.gait))*L.hop:0;
  const tr=L.tremble>0.02?R(-1,1)*L.tremble:0, trY=L.tremble>0.02?R(-.6,.6)*L.tremble:0;
  L.el.style.transform=`translate(${L.x+tr}px,${L.y+hop+trY}px) rotate(${L.rot+(L.walk?Math.sin(L.gait)*L.tilt:0)}deg) scale(${L.mirror*L.sx},${L.sy})`;
}
function physics(t){
  const dt=Math.min(.033,(t-lastT)/1000||.016);lastT=t;
  for(const L of letters){
    if(L.walk){L.x+=L.walk*L.speed*dt;L.gait+=dt*L.gaitF*(0.7+L.speed/90);}
    if(L.air){L.vy+=1500*dt;L.y+=L.vy*dt;
      if(L.y>=L.floor){L.y=L.floor;L.air=false;L.sy=.82;L.sx=1.14;
        setTimeout(()=>{L.sy=1;L.sx=1},110);}}
    L.tremble*=Math.pow(.12,dt);
    draw(L);
  }
  raf=requestAnimationFrame(physics);
}
function jump(L,v){if(!L.air){L.air=true;L.vy=-v;L.trembled=true;}}
async function go(dir){
  if(busy)return;
  i=(i+dir+PAGES.length)%PAGES.length;
  if(reduced){renderStatic();return;}
  busy=true;
  const W=stage.clientWidth,old=letters;
  const glow=stage.querySelector('.glow'),hook=stage.querySelector('.hook');
  glow.style[dir>0?'right':'left']='-12%';glow.style[dir>0?'left':'right']='auto';
  lastT=performance.now();raf=requestAnimationFrame(physics);
  /* 1 — first letter steps to edge, jumps down off the platform */
  const first=old[dir>0?0:old.length-1],rest=old.filter(L=>L!==first);
  const edgeX=dir*W*.30;
  first.walk=dir;first.speed=R(80,96);
  while(dir>0?first.x<edgeX:first.x>edgeX)await sleep(16);
  first.walk=0;first.floor=20;jump(first,R(300,360));
  await sleep(R(340,420));
  /* 2 — slow bumble forward */
  const bumble=R(46,56);first.walk=dir;first.speed=bumble;first.gaitF=R(6,7.5);
  await sleep(R(680,820));
  /* 3 — stop, mirror around, lean back/forward yelling; others jump+tremble */
  first.walk=0;first.mirror=-1;
  for(let yell=0;yell<2;yell++){
    first.rot=dir*R(10,15);first.sy=1.06;await sleep(150);
    first.rot=-dir*R(13,18);first.sx=1.1;
    rest.forEach((L,k)=>setTimeout(()=>{jump(L,R(240,380));L.tremble=R(2.5,5);},k*R(20,70)));
    await sleep(230);first.rot=0;first.sx=1;first.sy=1;await sleep(120);
  }
  /* 4 — rest walk slightly faster, gaining speed; leader back on, slower.
        Incoming title pushed in simultaneously, squished, heels dug in. */
  const incoming=makeLayer(PAGES[i]);letters=[...old,...incoming];
  incoming.forEach((L,k)=>{L.x=-dir*(W*.75)+dir*k*3;L.sx=.78;L.rot=-dir*R(6,10);});
  const pushIn=(async()=>{
    const t0=performance.now(),dur=R(1850,2150),from=incoming.map(L=>L.x);
    while(performance.now()-t0<dur){const p=(performance.now()-t0)/dur,e=1-Math.pow(1-p,2);
      incoming.forEach((L,k)=>{L.x=from[k]*(1-e)+dir*k*1.5*e;L.sx=.78+.14*e;});
      await sleep(16);}
  })();
  first.mirror=1;first.walk=dir;first.speed=bumble*R(.78,.88);first.gaitF=R(5.5,7);
  rest.forEach(L=>{L.floor=20;L.walk=dir;L.speed=bumble*R(1.12,1.3);});
  const ordered=[first,...rest.sort((a,b)=>dir*(b.x-a.x))];
  let piled=false;const t0=performance.now();
  while(!piled&&performance.now()-t0<3400){
    for(let k=1;k<ordered.length;k++){const L=ordered[k],ahead=ordered[k-1];
      const gap=dir*(ahead.x-L.x);
      if(L.walk)L.speed=Math.min(240,L.speed+(gap>120?2.6:gap>60?5:8.5));
      if(L.walk&&gap<16){ /* traffic pileup collision */
        L.walk=0;L.x=ahead.x-dir*R(11,16);L.rot=R(-16,16);L.sx=.84;L.sy=1.12;
        jump(L,R(120,220));ahead.rot+=R(-9,9);ahead.sx=.9;
        if(k===ordered.length-1)piled=true;
      }}
    await sleep(16);
  }
  first.walk=0;rest.forEach(L=>L.walk=0);
  await sleep(220);
  /* 5 — hook wraps jumble, squishes, drags offscreen */
  const cx=old.reduce((s,L)=>s+L.x,0)/old.length;
  hook.style.left=`calc(50% + ${cx+dir*70}px)`;hook.style.opacity=1;
  await hook.animate([{transform:`translate(${dir*90}px,-30px) rotate(${dir*40}deg)`},
    {transform:`translate(0,0) rotate(${-dir*18}deg)`}],{duration:420,easing:'cubic-bezier(.3,1.4,.4,1)',fill:'forwards'}).finished;
  old.forEach(L=>{L.x=cx+(L.x-cx)*.62;L.sx*=.82;L.rot+=R(-7,7);});
  await sleep(170);
  const drag=(async()=>{const s=performance.now();
    while(performance.now()-s<620){const p=(performance.now()-s)/620,e=p*p;
      old.forEach(L=>{L.x+=dir*(6+46*e);L.rot+=dir*R(.4,1.6);});
      hook.style.left=`calc(50% + ${cx+dir*(70+W*.75*e)}px)`;await sleep(16);}
    old.forEach(L=>L.layer.remove());})();
  await pushIn;await drag;
  /* 6 — hook yanks back past incoming title: reactions */
  hook.animate([{transform:'translate(0,0)'},{transform:`translate(${-dir*W*1.1}px,-14px) rotate(${-dir*70}deg)`,opacity:0}],
    {duration:520,easing:'cubic-bezier(.6,0,.9,.4)',fill:'forwards'});
  [...incoming].sort((a,b)=>dir*(b.x-a.x)).forEach((L,k)=>
    setTimeout(()=>{if(Math.random()<.82){jump(L,R(170,320));L.tremble=R(2,4.6);}else L.tremble=R(.8,1.8);},120+k*R(55,105)));
  await sleep(600);hook.style.opacity=0;
  /* 7 — incinerator glow; non-tremblers may jump+tremble, tremblers slump */
  await glow.animate([{opacity:0},{opacity:.95,offset:.35},{opacity:.55,offset:.7},{opacity:0}],
    {duration:950,easing:'ease-out'}).finished;
  incoming.forEach(L=>{
    if(!L.trembled&&Math.random()<.65){jump(L,R(200,330));L.tremble=R(2.4,4.8);}
    else if(L.trembled){L.y=L.floor+4;L.sy=.9;L.rot=R(-5,5);}
  });
  await sleep(480);
  incoming.forEach(L=>{L.x=0;L.y=0;L.floor=0;L.rot=0;L.sx=1;L.sy=1;L.mirror=1;draw(L);});
  letters=incoming;stage.dataset.state=PAGES[i];
  dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');
  cancelAnimationFrame(raf);busy=false;
}
renderStatic();
root.querySelector('.prev').onclick=()=>go(-1);
root.querySelector('.next').onclick=()=>go(1);

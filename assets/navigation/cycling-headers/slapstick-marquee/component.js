const PAGES=['OVERVIEW','COMPONENTS','PLAYGROUND','SETTINGS'];let i=0,busy=false;
const root=document.currentScript.previousElementSibling,stage=root.querySelector('.stage'),dots=root.nextElementSibling;
const render=w=>{stage.innerHTML=[...w].map(c=>`<span class="ch">${c===' '?'&nbsp;':c}</span>`).join('')+'<span class="hook">🪝</span><span class="tee">⊣</span>';
 dots.textContent=PAGES.map((_,k)=>k===i?'●':'○').join(' ');stage.dataset.state=PAGES[i]};
render(PAGES[0]);
async function go(dir){if(busy)return;busy=true;const chs=[...stage.querySelectorAll('.ch')],W=stage.clientWidth;
 // letters notice late, bump into each other, bolt offstage in travel direction
 await Promise.all(chs.map((c,k)=>c.animate([
  {transform:'translate(0,0) rotate(0)'},
  {transform:`translate(${dir*(k?-10:22)}px,${k?-6:0}px) rotate(${dir*(k?10:0)}deg)`,offset:.25},
  {transform:`translate(${dir*(W*.45-k*16)}px,${k%2?-14:8}px) rotate(${dir*(25+k*18)}deg)`,opacity:0}],
  {duration:760,delay:k*130,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'}).finished));
 const hook=stage.querySelector('.hook'); // hook drags stragglers off
 await hook.animate([{opacity:0,transform:`translate(${dir*60}px,-50%)`},{opacity:1,transform:`translate(${-dir*W*.55}px,-50%)`,offset:.55},{opacity:0,transform:`translate(${dir*80}px,-50%)`}],{duration:560}).finished;
 i=(i+dir+PAGES.length)%PAGES.length;render(PAGES[i]);
 const tee=stage.querySelector('.tee'),nc=[...stage.querySelectorAll('.ch')]; // sideways T pushes new title in
 tee.style.left=dir>0?'.2em':'auto';tee.style.right=dir>0?'auto':'.2em';
 tee.animate([{opacity:0,transform:`translate(${-dir*70}px,-50%) scaleX(${dir})`},{opacity:1,transform:`translate(${dir*14}px,-50%) scaleX(${dir})`,offset:.4},{opacity:0,transform:`translate(${-dir*80}px,-50%) scaleX(${dir})`}],{duration:780});
 await Promise.all(nc.map((c,k)=>c.animate([
  {transform:`translate(${-dir*W*.5}px,0)`,opacity:0},
  {transform:`translate(${dir*12}px,0)`,opacity:1,offset:.68},
  {transform:`translate(${-dir*5}px,0)`,offset:.86},{transform:'translate(0,0)'}],
  {duration:780,delay:k*80,easing:'cubic-bezier(.2,1.5,.3,1)'}).finished));
 busy=false}
root.querySelector('.prev').onclick=()=>go(-1);
root.querySelector('.next').onclick=()=>go(1);

const S=['NOW','TBD','TBA'];let i=0,busy=false;const el=document.currentScript.previousElementSibling;
const render=w=>el.innerHTML=[...w].map(c=>`<span class="ch">${c}</span>`).join('')+'<span class="hook">🪝</span><span class="tee">⊣</span>';
render(S[0]);
el.onclick=async()=>{if(busy)return;busy=true;const chs=[...el.querySelectorAll('.ch')];
 // run off: first bolts, others delayed, bump
 await Promise.all(chs.map((c,k)=>c.animate([
  {transform:'translate(0,0) rotate(0)'},
  {transform:`translate(${k?-6:14}px,${k?-4:0}px) rotate(${k?8:0}deg)`,offset:.3},
  {transform:`translate(${90-k*18}px,${k%2?-10:6}px) rotate(${20+k*15}deg)`,opacity:0}],
  {duration:480,delay:k*110,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'}).finished));
 const hook=el.querySelector('.hook');
 await hook.animate([{opacity:0,transform:'translate(30px,-50%)'},{opacity:1,transform:'translate(-40px,-50%)',offset:.5},{opacity:0,transform:'translate(40px,-50%)'}],{duration:380}).finished;
 i=(i+1)%3;render(S[i]);el.dataset.state=S[i];
 const tee=el.querySelector('.tee'),nc=[...el.querySelectorAll('.ch')];
 tee.animate([{opacity:0,transform:'translate(-30px,-50%)'},{opacity:1,transform:'translate(6px,-50%)',offset:.4},{opacity:0,transform:'translate(-34px,-50%)'}],{duration:520});
 await Promise.all(nc.map((c,k)=>c.animate([
  {transform:'translate(-70px,0)',opacity:0},
  {transform:'translate(8px,0)',opacity:1,offset:.7},
  {transform:'translate(-3px,0)',offset:.88},{transform:'translate(0,0)'}],
  {duration:520,delay:k*60,easing:'cubic-bezier(.2,1.5,.3,1)'}).finished));
 busy=false};

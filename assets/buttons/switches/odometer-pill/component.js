const STATES=['NOW','TBD','TBA'];let i=0,busy=false;
const el=document.currentScript.previousElementSibling;
function build(word){el.innerHTML=[...word].map(c=>`<span class="slot"><span class="drum"><span>${c}</span></span></span>`).join('')}
build(STATES[0]);
el.addEventListener('click',async()=>{if(busy)return;busy=true;
 const from=STATES[i];i=(i+1)%3;const to=STATES[i];
 el.animate([{transform:'scale(1,1)'},{transform:'scale(1.04,.9)',offset:.25},{transform:'scale(1,1)'}],{duration:180,easing:'ease-out'});
 el.dataset.state=to;el.setAttribute('aria-label','State '+to);
 const jobs=[...el.querySelectorAll('.drum')].map((drum,k)=>{
  const a=from[k].charCodeAt(0),b=to[k].charCodeAt(0);
  const steps=[];let c=a;while(c!==b){c=65+(c-64)%26;steps.push(String.fromCharCode(c))}
  drum.innerHTML=[from[k],...steps].map(x=>`<span>${x}</span>`).join('');
  const dist=steps.length;
  return drum.animate([
   {transform:'translateY(0)',filter:'blur(0)'},
   {transform:`translateY(${-dist*.55}em)`,filter:'blur(2px)',offset:.55},
   {transform:`translateY(${-dist-0.14}em)`,filter:'blur(0)',offset:.82},
   {transform:`translateY(${-dist+0.05}em)`,offset:.93},
   {transform:`translateY(${-dist}em)`}],
   {duration:420+dist*28,delay:k*70,easing:'cubic-bezier(.2,1.6,.3,1)',fill:'forwards'}).finished});
 await Promise.all(jobs);build(to);busy=false;});

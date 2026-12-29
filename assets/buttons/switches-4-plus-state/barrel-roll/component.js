const S=['IDEA','PLAN','BUILD','TEST','SHIP'];let i=0,turns=0;const el=document.currentScript.previousElementSibling;
el.onclick=()=>{turns++;el.animate([{transform:`rotateX(${(turns-1)*360}deg)`},{transform:`rotateX(${turns*360+18}deg) scale(1.03)`,offset:.8},{transform:`rotateX(${turns*360}deg)`}],{duration:650,easing:'cubic-bezier(.2,1.3,.3,1)',fill:'forwards'});
 setTimeout(()=>{i=(i+1)%S.length;el.textContent=S[i];el.dataset.state=S[i];el.dataset.i=i},300)};

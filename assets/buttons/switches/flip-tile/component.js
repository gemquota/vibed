const S=['NOW','TBD','TBA'];let i=0;const el=document.currentScript.previousElementSibling;
el.onclick=()=>{const a=el.animate([{transform:'rotateX(0) scale(1)'},{transform:'rotateX(88deg) scale(1.05,.92)',offset:.45},{transform:'rotateX(-14deg) scale(1.02,1.04)',offset:.78},{transform:'rotateX(0) scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.4,.4,1)'});
 setTimeout(()=>{i=(i+1)%3;el.textContent=S[i];el.dataset.state=S[i]},235)};

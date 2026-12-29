const S=['NOW','TBD','TBA'];let i=0;const el=document.currentScript.previousElementSibling;
el.onclick=()=>{el.animate([{transform:'scale(1,1)',filter:'blur(0)'},{transform:'scale(1.25,.62)',filter:'blur(3px)',offset:.4},{transform:'scale(.9,1.18)',filter:'blur(1px)',offset:.7},{transform:'scale(1,1)',filter:'blur(0)'}],{duration:620,easing:'cubic-bezier(.3,1.6,.4,1)'});
 setTimeout(()=>{i=(i+1)%3;el.textContent=S[i];el.dataset.state=S[i]},250)};

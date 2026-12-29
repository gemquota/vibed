const S=['NOW','TBD','TBA'];let i=0;const el=document.currentScript.previousElementSibling;
el.onclick=()=>{el.classList.remove('sweeping');void el.offsetWidth;el.classList.add('sweeping');
 setTimeout(()=>{i=(i+1)%3;el.textContent=S[i];el.dataset.state=S[i];
  el.animate([{boxShadow:'0 0 0 0 #888a'},{boxShadow:'0 0 0 14px #8880'}],{duration:480})},270)};

const el=document.currentScript.previousElementSibling;
el.onclick=()=>el.animate([{transform:'scale(1,1)'},{transform:'scale(1.15,.8)',offset:.2},{transform:'scale(.92,1.12)',offset:.45},{transform:'scale(1.05,.95)',offset:.65},{transform:'scale(.98,1.02)',offset:.82},{transform:'scale(1,1)'}],{duration:650,easing:'ease-out'});

const el=document.currentScript.previousElementSibling;
el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();
 const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 el.style.transition='transform .12s';el.style.transform=`translate(${x*.35}px,${y*.45}px)`});
el.addEventListener('pointerleave',()=>{el.style.transition='transform .55s cubic-bezier(.2,1.9,.3,1)';el.style.transform='translate(0,0)'});

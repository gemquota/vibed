/* Barrel Roll — explicit init contract (docs/ASSET-CONTRACT.md). */
function initBarrelRoll(el) {
  if (!el) throw new Error('Barrel Roll: init requires an element');
  if (el.__vibedHandle) return el.__vibedHandle;
  const S = ['IDEA','PLAN','BUILD','TEST','SHIP'];
  let i = Math.max(0, S.indexOf(el.dataset.state)), turns = 0, timer = null, busy = false;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render() {
    el.textContent = S[i]; el.dataset.state = S[i]; el.dataset.i = i;
    el.setAttribute('aria-label', 'Barrel Roll state ' + S[i] + ', activate to change');
    const st = document.querySelector('[data-vibed-status]');
    if (st) st.textContent = 'Barrel Roll: ' + S[i];
  }
  function onClick() {
    if (busy) return;
    if (reduced()) { i = (i + 1) % S.length; render(); return; }
    busy = true; turns++;
    el.animate([{transform:`rotateX(${(turns-1)*360}deg)`},{transform:`rotateX(${turns*360+18}deg) scale(1.03)`,offset:.8},{transform:`rotateX(${turns*360}deg)`}],{duration:650,easing:'cubic-bezier(.2,1.3,.3,1)',fill:'forwards'});
    timer = setTimeout(() => { i = (i + 1) % S.length; render(); busy = false; }, 300);
  }
  function reset() {
    clearTimeout(timer); timer = null; busy = false; i = 0; turns = 0;
    el.getAnimations?.().forEach(a => a.cancel());
    el.style.transform = ''; render();
  }
  function destroy() {
    clearTimeout(timer); el.removeEventListener('click', onClick);
    delete el.__vibedHandle; delete el.dataset.vibedInit;
  }
  el.addEventListener('click', onClick);
  el.dataset.vibedInit = '1'; render();
  const handle = { reset, destroy, get state() { return S[i]; } };
  el.__vibedHandle = handle;
  return handle;
}
try {
  const el = document.querySelector('[data-vibed="barrel-roll"]');
  if (el) {
    const handle = initBarrelRoll(el);
    document.querySelector('[data-vibed-reset]')?.addEventListener('click', () => handle.reset());
  }
} catch (err) {
  document.body.insertAdjacentHTML('beforeend',
    '<p role="alert">Component failed to initialise: ' + err.message + '</p>');
  throw err;
}

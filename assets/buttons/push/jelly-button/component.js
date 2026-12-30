/* Jelly Button — explicit init contract (docs/ASSET-CONTRACT.md). */
function initJellyButton(el) {
  if (!el) throw new Error('Jelly Button: init requires an element');
  if (el.__vibedHandle) return el.__vibedHandle;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function onClick() {
    if (reduced()) return; // state-free button: no motion is the reduced behaviour
    el.animate([{transform:'scale(1,1)'},{transform:'scale(1.15,.8)',offset:.2},{transform:'scale(.92,1.12)',offset:.45},{transform:'scale(1.05,.95)',offset:.65},{transform:'scale(.98,1.02)',offset:.82},{transform:'scale(1,1)'}],{duration:650,easing:'ease-out'});
  }
  function reset() { el.getAnimations?.().forEach(a => a.cancel()); el.style.transform = ''; }
  function destroy() {
    el.removeEventListener('click', onClick);
    delete el.__vibedHandle; delete el.dataset.vibedInit;
  }
  el.addEventListener('click', onClick);
  el.dataset.vibedInit = '1';
  const handle = { reset, destroy };
  el.__vibedHandle = handle;
  return handle;
}
try {
  const el = document.querySelector('[data-vibed="jelly-button"]');
  if (el) {
    const handle = initJellyButton(el);
    document.querySelector('[data-vibed-reset]')?.addEventListener('click', () => handle.reset());
  }
} catch (err) {
  document.body.insertAdjacentHTML('beforeend',
    '<p role="alert">Component failed to initialise: ' + err.message + '</p>');
  throw err;
}

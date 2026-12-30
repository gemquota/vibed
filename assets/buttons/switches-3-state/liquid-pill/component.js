/* Liquid Pill — explicit init contract (docs/ASSET-CONTRACT.md).
   initLiquidPill(el) -> {reset, destroy}; repeated init is a no-op returning
   the existing handle. Auto-inits [data-vibed="liquid-pill"] and wires an
   optional [data-vibed-reset] button + [data-vibed-status] live region. */
function initLiquidPill(el) {
  if (!el) throw new Error('Liquid Pill: init requires an element');
  if (el.__vibedHandle) return el.__vibedHandle;
  const S = ['NOW','TBD','TBA'];
  let i = Math.max(0, S.indexOf(el.dataset.state)), timer = null, busy = false;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render() {
    el.textContent = S[i]; el.dataset.state = S[i];
    el.setAttribute('aria-label', 'Liquid Pill state ' + S[i] + ', activate to change');
    const st = document.querySelector('[data-vibed-status]');
    if (st) st.textContent = 'Liquid Pill: ' + S[i];
  }
  function advance() {
    i = (i + 1) % S.length; render(); busy = false;
  }
  function onClick() {
    if (busy) return;
    if (reduced()) { advance(); return; }
    busy = true;
    el.animate([{transform:'scale(1,1)',filter:'blur(0)'},{transform:'scale(1.25,.62)',filter:'blur(3px)',offset:.4},{transform:'scale(.9,1.18)',filter:'blur(1px)',offset:.7},{transform:'scale(1,1)',filter:'blur(0)'}],{duration:620,easing:'cubic-bezier(.3,1.6,.4,1)'});
    timer = setTimeout(advance, 250);
  }
  function reset() {
    clearTimeout(timer); timer = null; busy = false; i = 0;
    el.getAnimations?.().forEach(a => a.cancel());
    render();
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
  const el = document.querySelector('[data-vibed="liquid-pill"]');
  if (el) {
    const handle = initLiquidPill(el);
    document.querySelector('[data-vibed-reset]')?.addEventListener('click', () => handle.reset());
  }
} catch (err) {
  document.body.insertAdjacentHTML('beforeend',
    '<p role="alert">Component failed to initialise: ' + err.message + '</p>');
  throw err;
}

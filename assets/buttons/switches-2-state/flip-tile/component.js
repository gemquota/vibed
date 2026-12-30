/* Flip Tile — explicit init contract (docs/ASSET-CONTRACT.md).
   initFlipTile(el) -> {reset, destroy}; repeated init is a no-op returning
   the existing handle. Auto-inits [data-vibed="flip-tile"] and wires an
   optional [data-vibed-reset] button + [data-vibed-status] live region. */
function initFlipTile(el) {
  if (!el) throw new Error('Flip Tile: init requires an element');
  if (el.__vibedHandle) return el.__vibedHandle;
  const S = ['ON','OFF'];
  let i = Math.max(0, S.indexOf(el.dataset.state)), timer = null, busy = false;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render() {
    el.textContent = S[i]; el.dataset.state = S[i];
    el.setAttribute('aria-label', 'Flip Tile state ' + S[i] + ', activate to change');
    el.setAttribute('aria-pressed', String(i === 0));
    const st = document.querySelector('[data-vibed-status]');
    if (st) st.textContent = 'Flip Tile: ' + S[i];
  }
  function advance() {
    i = (i + 1) % S.length; render(); busy = false;
  }
  function onClick() {
    if (busy) return;
    if (reduced()) { advance(); return; }
    busy = true;
    el.animate([{transform:'rotateX(0) scale(1)'},{transform:'rotateX(88deg) scale(1.05,.92)',offset:.45},{transform:'rotateX(-14deg) scale(1.02,1.04)',offset:.78},{transform:'rotateX(0) scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.4,.4,1)'});
    timer = setTimeout(advance, 235);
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
  const el = document.querySelector('[data-vibed="flip-tile"]');
  if (el) {
    const handle = initFlipTile(el);
    document.querySelector('[data-vibed-reset]')?.addEventListener('click', () => handle.reset());
  }
} catch (err) {
  document.body.insertAdjacentHTML('beforeend',
    '<p role="alert">Component failed to initialise: ' + err.message + '</p>');
  throw err;
}

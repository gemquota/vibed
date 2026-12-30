/* Magnetic Button — explicit init contract (docs/ASSET-CONTRACT.md).
   initMagneticButton(el) -> {reset, destroy}; repeated init returns the
   existing handle (no duplicate listeners). No sibling-element assumption:
   pass the element, or mark it data-vibed="magnetic-button" for auto-init.
   Lean applies to mouse/pen pointers only; touch and keyboard use the
   native button behaviour untouched. Reduced motion disables the lean. */
function initMagneticButton(el) {
  if (!el) throw new Error('Magnetic Button: init requires an element');
  if (el.__vibedHandle) return el.__vibedHandle;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function onMove(e) {
    if (reduced() || (e.pointerType && e.pointerType === 'touch')) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    el.style.transition = 'transform .12s';
    el.style.transform = `translate(${x * .35}px,${y * .45}px)`;
  }
  function onLeave() {
    el.style.transition = reduced() ? 'none' : 'transform .55s cubic-bezier(.2,1.9,.3,1)';
    el.style.transform = 'translate(0,0)';
  }
  function reset() { onLeave(); }
  function destroy() {
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerleave', onLeave);
    el.style.transform = ''; el.style.transition = '';
    delete el.__vibedHandle; delete el.dataset.vibedInit;
  }
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);
  el.dataset.vibedInit = '1';
  const handle = { reset, destroy };
  el.__vibedHandle = handle;
  return handle;
}
try {
  const el = document.querySelector('[data-vibed="magnetic-button"]');
  if (el) {
    const handle = initMagneticButton(el);
    document.querySelector('[data-vibed-reset]')?.addEventListener('click', () => handle.reset());
  }
} catch (err) {
  document.body.insertAdjacentHTML('beforeend',
    '<p role="alert">Component failed to initialise: ' + err.message + '</p>');
  throw err;
}

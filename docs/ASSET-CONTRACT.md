# Vibed asset contract

Every asset is a reusable component with six files in
`assets/<section>/<subsection>/<asset>/`:

| File | Contents |
|---|---|
| `demo.html` | Self-contained demo: inlines `component.css` + `component.js` verbatim, has an `<h1>`, a back link to the catalogue, a Reset button (`data-vibed-reset`) and a status live region (`data-vibed-status`) |
| `component.css` | Component styles only (no page layout) |
| `component.js` | Component behaviour (contract below) |
| `meta.json` | `id`, `name`, `section`, `subsection`, `path` — must agree with `database/assets.json` |
| `prompt.md` | Build-from-scratch prompt that produced the asset |
| `README.md` | What it is, states, embedding notes |

Catalogue metadata lives in `database/assets.json` (required: `id`,
`name`, `section`, `subsection`, `kind`, `desc`, `tags`, `states`,
`path`, `files`, `url`, `raw`). `scripts/sync-docs.py` regenerates the
catalogue page + `docs/` demo mirrors from it; never hand-edit the
generated index or mirrors. `python3 scripts/validate-assets.py` checks
the whole contract and exits non-zero on any failure.

## Component.js contract

- **Explicit init**: `init<Name>(el)` takes the element — no
  `document.currentScript.previousElementSibling` or other positional
  assumptions. It returns a handle `{ reset, destroy, state? }`.
- **Idempotent**: repeated init on the same element returns the existing
  handle and adds no duplicate listeners.
- **Auto-init**: if the page contains `[data-vibed="<asset-id>"]`, the
  script initialises it and wires `[data-vibed-reset]` to `reset()`.
  Embedders who manage their own lifecycle call `init<Name>` directly.
- **Reset** returns the component to its documented initial state
  (first state / rest transform), cancels pending timers/animations,
  and updates ARIA + the status live region.
- **Destroy** removes every listener the component added and clears
  inline transform/transition it set.
- **Failure is visible**: init with no element throws; auto-init
  failures insert a `role="alert"` message. Never silently substitute
  a static placeholder while reporting success.
- **Input**: native `<button>` semantics — keyboard (Enter/Space) and
  touch work without extra code. Pointer-only effects (e.g. Magnetic
  lean) apply to mouse/pen only and must not break touch/keyboard.
- **Accessibility**: state is exposed via `aria-label` (and
  `aria-pressed` for 2-state), `:focus-visible` outline in CSS,
  minimum 44px touch target, state changes announced through the
  demo's `role="status"` region.
- **Reduced motion**: `prefers-reduced-motion: reduce` means instant
  state change with no animation/lean; CSS transitions/animations are
  disabled under the same media query.
- **Determinism**: state machines are deterministic; randomised
  components accept a seed (`?seed=N` or `data-seed`) so replay is
  reproducible, and route all randomness through the seeded generator.
- **No dependencies**, no external requests, no accumulating timers:
  transitions guard re-entry (`busy`) or cancel on reset/destroy.

## Testing

- `python3 scripts/validate-assets.py` — catalogue/contract/mirrors.
- `node --test scripts/test-vibed.mjs` — catalogue filter/categories/
  broken-entry handling, Magnetic + switch init/reset/destroy contracts
  against DOM stubs, seeded-RNG reproducibility shape.
- Manual (owed per change): 390px + desktop rendering, keyboard walk,
  reduced-motion, Moto g57. Static checks are not device proof.

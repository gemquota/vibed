# FPS Edge Chart

Self-contained FPS display: 1.618:1 edge rectangle (97x60) with current FPS and a 0-60 line graph of the last minute, sampled every 250ms. Tap expands to full screen width, 3x as high, with axes, notches and values; tap again to shrink. Line colour shifts green >=50, amber >=30, red below 30.

## Use

Include `component.css` then `component.js` (or inline the CSS via `window.__FPS_EDGE_CHART_CSS__`). It self-mounts bottom-right, samples `requestAnimationFrame`, no framework or game coupling. Guarded against double-mount.

Harvested from Centi (`gemquota/centi` fps-chart.js), 2027-01-01.

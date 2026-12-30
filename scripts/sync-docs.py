#!/usr/bin/env python3
"""Regenerate the GitHub Pages entry points from database/assets.json.

Pages serves docs/ (verified 2026-12-29: /vibed/ 200, everything
outside docs/ 404), so each asset's self-contained demo.html is
mirrored to docs/<asset path>/demo.html and the catalogue page links
to the mirrors with relative URLs.

The catalogue is metadata-driven: the asset list embedded in
index.html is generated here from database/assets.json (the source of
truth) because Pages cannot fetch database/ at runtime. Search and
category filtering live in catalogue.js (copied to root + docs/).
Run before pushing asset changes:

    python3 scripts/sync-docs.py
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
catalog = json.loads((ROOT / "database/assets.json").read_text())
assets = catalog["assets"]

for a in assets:
    demo = ROOT / a["path"] / "demo.html"
    mirror = ROOT / "docs" / a["path"] / "demo.html"
    mirror.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(demo, mirror)

shutil.copyfile(ROOT / "catalogue.js", ROOT / "docs" / "catalogue.js")

embedded = json.dumps(
    [
        {k: a.get(k) for k in ("id", "name", "section", "subsection",
                               "kind", "desc", "tags", "states", "path", "url")}
        for a in assets
    ],
    ensure_ascii=False,
).replace("</", "<\\/")

index = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vibed — UI asset catalogue</title>
<style>
*{{box-sizing:border-box}}
body{{font-family:system-ui;margin:0;padding:1rem;background:#f4f4f4;color:#111}}
main{{max-width:60rem;margin:0 auto}}
.controls{{display:flex;flex-wrap:wrap;gap:.75rem;margin:1rem 0}}
.controls label{{display:grid;gap:.25rem;flex:1 1 12rem}}
input,select{{min-height:44px;padding:.5em;font:inherit;width:100%}}
:focus-visible{{outline:3px solid #555;outline-offset:2px}}
ul{{list-style:none;padding:0;display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(16rem,100%),1fr))}}
li{{background:#fff;border:2px solid #111;border-radius:14px;padding:1rem}}
li h2{{margin:.1rem 0;font-size:1.1rem}}
.meta{{color:#444;font-size:.9rem}}
.desc{{overflow-wrap:anywhere}}
.links a{{display:inline-flex;align-items:center;min-height:44px;margin-right:1rem}}
.broken{{border-color:#b00020;color:#b00020}}
@media(prefers-reduced-motion:reduce){{*{{transition:none;animation:none}}}}
</style>
</head>
<body>
<main>
<h1>Vibed</h1>
<p>{len(assets)} assets. Library of vibe-coded UI assets for reuse.</p>
<div class="controls">
<label>Search assets
<input id="catalogue-search" type="search" placeholder="name, kind, tag…">
</label>
<label>Category
<select id="catalogue-category"><option value="">All categories</option></select>
</label>
</div>
<p id="catalogue-count" role="status" aria-live="polite"></p>
<ul id="catalogue-list"></ul>
<p id="catalogue-empty" hidden>No assets match. Clear the search or category.</p>
<p><a href="https://github.com/gemquota/vibed">github.com/gemquota/vibed</a></p>
</main>
<script id="catalogue-data" type="application/json">{embedded}</script>
<script src="catalogue.js"></script>
</body>
</html>
"""
(ROOT / "index.html").write_text(index)
(ROOT / "docs/index.html").write_text(index)
(ROOT / ".nojekyll").write_text("")
(ROOT / "docs/.nojekyll").write_text("")
print(f"synced {len(assets)} demos to docs/, catalogue index.html + docs/index.html written")

#!/usr/bin/env python3
"""Regenerate the GitHub Pages entry points from database/assets.json.

Pages serves docs/ (verified 2026-12-29: /vibed/ 200, everything
outside docs/ 404), so each asset's self-contained demo.html is
mirrored to docs/<asset path>/demo.html and docs/index.html links
to the mirrors with relative URLs — every advertised link is a
directly executable live demo, not a GitHub source view.

The same index is written to the repo root, so switching the Pages
source to the main-branch root also works (demos then resolve from
assets/ directly). Run before pushing asset changes:

    python3 scripts/sync-docs.py
"""
import json, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
catalog = json.loads((ROOT / "database/assets.json").read_text())
assets = catalog["assets"]

items = []
for a in assets:
    demo = ROOT / a["path"] / "demo.html"
    mirror = ROOT / "docs" / a["path"] / "demo.html"
    mirror.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(demo, mirror)
    items.append(
        f'<li><a href="{a["path"]}/demo.html">{a["name"]}</a> '
        f'<small>{a["section"]} / {a["subsection"]} · {a["kind"]}</small> '
        f'<a href="{a["url"]}">source</a></li>'
    )

index = (
    "<!doctype html><meta charset=utf-8>"
    '<meta name=viewport content="width=device-width,initial-scale=1">'
    "<title>Vibed</title><h1>Vibed</h1>"
    f"<p>{len(assets)} assets. Live demos:</p><ul>"
    + "".join(items)
    + "</ul>"
    '<p><a href="https://github.com/gemquota/vibed">github.com/gemquota/vibed</a></p>\n'
)
(ROOT / "index.html").write_text(index)
(ROOT / "docs/index.html").write_text(index)
(ROOT / ".nojekyll").write_text("")
(ROOT / "docs/.nojekyll").write_text("")
print(f"synced {len(assets)} demos to docs/, index.html + docs/index.html written")

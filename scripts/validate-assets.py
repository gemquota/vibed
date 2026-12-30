#!/usr/bin/env python3
"""Validate the vibed catalogue (card 31).

Checks database/assets.json against the repo on disk: required fields,
unique ids/paths, taxonomy membership, the six contract files per asset,
meta.json agreeing with the catalogue entry, and the docs/ demo mirror
that GitHub Pages serves. Exits non-zero on any failure.

Usage: python3 scripts/validate-assets.py [repo-root]
"""
import json
import sys
from pathlib import Path

REQUIRED_FIELDS = ["id", "name", "section", "subsection", "kind", "desc",
                   "tags", "states", "path", "files", "url", "raw"]
CONTRACT_FILES = ["demo.html", "component.css", "component.js",
                  "meta.json", "prompt.md", "README.md"]


def validate(root: Path) -> list[str]:
    errors: list[str] = []
    catalog_path = root / "database" / "assets.json"
    try:
        catalog = json.loads(catalog_path.read_text())
    except Exception as e:  # noqa: BLE001 - report, don't crash
        return [f"database/assets.json unreadable: {e}"]
    assets = catalog.get("assets")
    if not isinstance(assets, list) or not assets:
        return ["database/assets.json: 'assets' must be a non-empty list"]
    taxonomy = catalog.get("taxonomy") or {}
    seen_ids, seen_paths = set(), set()
    for a in assets:
        label = a.get("id", "<no id>")
        for f in REQUIRED_FIELDS:
            if f not in a:
                errors.append(f"{label}: missing field {f!r}")
        if a.get("id") in seen_ids:
            errors.append(f"{label}: duplicate id")
        seen_ids.add(a.get("id"))
        if a.get("path") in seen_paths:
            errors.append(f"{label}: duplicate path {a.get('path')!r}")
        seen_paths.add(a.get("path"))
        section, sub = a.get("section"), a.get("subsection")
        if taxonomy and section not in taxonomy:
            errors.append(f"{label}: section {section!r} not in taxonomy")
        elif taxonomy.get(section) and sub not in taxonomy[section]:
            errors.append(f"{label}: subsection {sub!r} not under {section!r} in taxonomy")
        if a.get("files") != CONTRACT_FILES:
            errors.append(f"{label}: files must be exactly {CONTRACT_FILES}")
        asset_dir = root / str(a.get("path", ""))
        for f in CONTRACT_FILES:
            if not (asset_dir / f).is_file():
                errors.append(f"{label}: missing {a.get('path')}/{f}")
        meta_path = asset_dir / "meta.json"
        if meta_path.is_file():
            try:
                meta = json.loads(meta_path.read_text())
                for f in ("id", "name", "section", "subsection", "path"):
                    if meta.get(f) != a.get(f):
                        errors.append(f"{label}: meta.json {f}={meta.get(f)!r} != catalogue {a.get(f)!r}")
            except Exception as e:  # noqa: BLE001
                errors.append(f"{label}: meta.json unreadable: {e}")
        mirror = root / "docs" / str(a.get("path", "")) / "demo.html"
        if not mirror.is_file():
            errors.append(f"{label}: docs mirror missing ({mirror.relative_to(root)}); run scripts/sync-docs.py")
        demo_path = asset_dir / "demo.html"
        if demo_path.is_file():
            demo = demo_path.read_text()
            if mirror.is_file() and mirror.read_text() != demo:
                errors.append(f"{label}: docs mirror differs from demo.html; run scripts/sync-docs.py")
            for f in ("component.css", "component.js"):
                src = asset_dir / f
                if src.is_file() and src.read_text().strip() not in demo:
                    errors.append(f"{label}: demo.html does not inline {f} verbatim")
            if "user-scalable=no" in demo:
                errors.append(f"{label}: demo.html disables zoom (user-scalable=no)")
            if 'name=viewport' not in demo and 'name="viewport"' not in demo:
                errors.append(f"{label}: demo.html missing viewport meta")
            if "All vibed assets" not in demo:
                errors.append(f"{label}: demo.html missing back link to catalogue")
            if "<h1" not in demo:
                errors.append(f"{label}: demo.html missing <h1>")
    # Catalogue page: generated from assets.json, search/filter present,
    # every asset id embedded, root and docs copies identical.
    for rel in ("index.html", "docs/index.html"):
        page = root / rel
        if not page.is_file():
            errors.append(f"catalogue {rel} missing; run scripts/sync-docs.py")
            continue
        text = page.read_text()
        for hook in ("catalogue-search", "catalogue-category", "catalogue-data", "catalogue.js"):
            if hook not in text:
                errors.append(f"catalogue {rel}: missing {hook}")
        for a in assets:
            if f'"id": "{a.get("id")}"' not in text:
                errors.append(f"catalogue {rel}: asset {a.get('id')} not embedded; run scripts/sync-docs.py")
    root_index, docs_index = root / "index.html", root / "docs/index.html"
    if root_index.is_file() and docs_index.is_file() and root_index.read_text() != docs_index.read_text():
        errors.append("catalogue index.html and docs/index.html differ; run scripts/sync-docs.py")
    for rel in ("catalogue.js", "docs/catalogue.js"):
        if not (root / rel).is_file():
            errors.append(f"{rel} missing; run scripts/sync-docs.py")
    return errors


def main() -> int:
    root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
    errors = validate(root)
    if errors:
        print(f"FAIL: {len(errors)} problem(s)")
        for e in errors:
            print(f"  - {e}")
        return 1
    count = len(json.loads((root / "database" / "assets.json").read_text())["assets"])
    print(f"OK: {count} assets valid (catalogue, contract files, meta, docs mirrors)")
    return 0


if __name__ == "__main__":
    sys.exit(main())

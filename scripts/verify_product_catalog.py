"""Reject an incomplete product catalogue before either static host deploys."""
import json
import re
import sys
from pathlib import Path

from PIL import Image
from sync_product_catalog import BRANDS, FORMATS, folder_identity, parse_variant, sources

# Reviewed existing source models. Removing a model/colour intentionally requires
# an explicit change to this floor rather than silently publishing fewer products.
MINIMUM = {"QTM-295844": 5, "QTM-303884": 3, "QTM-306038": 3, "QTM-314231": 6}


def verify(root):
    manifest = (root / "generated-product-catalog.js").read_text(encoding="utf-8")
    match = re.fullmatch(r"export const GENERATED_PRODUCTS = (\[.*\]);\s*", manifest, re.S)
    if not match:
        raise ValueError("Catalog not generated")
    products = json.loads(match.group(1))
    actual = {p["id"]: p for p in products}
    if len(actual) != len(products):
        raise ValueError("Duplicate product IDs")
    expected = {}
    for slug, (code, brand) in BRANDS.items():
        base = root / "assets/products" / slug
        if not base.is_dir():
            continue
        for folder in sorted(base.iterdir()):
            if not folder.is_dir() or folder.name.startswith("."):
                continue
            files = sources(folder)
            if not files:
                continue
            identity = folder_identity(folder.name, code, brand)
            if not identity:
                raise ValueError(f"Unrecognized product folder: {folder.name}")
            pid, _, series = identity
            if pid == "QTM-314231" and not series:
                continue
            ids = set()
            for file in files:
                color, variant = parse_variant(file, code)
                ids.add(color if pid == "QTM-314231" else variant["id"])
            if pid not in expected or series:
                expected[pid] = ids
    if set(actual) != set(expected):
        raise ValueError(f"Model mismatch: missing={set(expected)-set(actual)}, unexpected={set(actual)-set(expected)}")
    for pid, count in MINIMUM.items():
        if len(actual.get(pid, {}).get("variants", [])) < count:
            raise ValueError(f"{pid}: fewer than {count} reviewed colours")
    for pid, product in actual.items():
        variants = product["variants"]
        ids = {v["id"] for v in variants}
        if ids != expected[pid] or len(ids) != len(variants):
            raise ValueError(f"{pid}: missing or duplicate colours")
        for v in variants:
            photo = root / v["photo"].split("?", 1)[0]
            if not photo.is_file():
                raise ValueError(f"Missing preview for {pid}/{v['id']}")
            with Image.open(photo) as im:
                im.verify()
            frame = v["photoFrame"]
            if not (0 <= frame["left"] < frame["right"] <= frame["width"] and frame["height"] > 0):
                raise ValueError(f"Invalid preview bounds for {pid}/{v['id']}")
    if not re.search(r"generated-product-catalog\.js\?v=[a-f0-9]{16}", (root/"index.html").read_text(encoding="utf-8")):
        raise ValueError("Catalog cache version was not updated")
    count = sum(len(p["variants"]) for p in products)
    print(f"Catalog gate passed: {len(products)} source models / {count} colours, all previews validated")
    return products


if __name__ == "__main__":
    verify(Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve())

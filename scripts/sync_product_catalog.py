"""Build the browser product catalog from committed product folders."""
import hashlib
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps, ImageChops

BRANDS = dict(quantum=("QTM", "Quantum"), elephant=("ELP", "Elephant"),
              elfen=("EFN", "Elfen"), uni=("UNI", "Uni"), mitsubishi=("MIT", "Mitsubishi"),
              ultimatum=("ULT", "Ultimatum"), artifact=("ATF", "Artifact"),
              cross=("CROSS", "CROSS"))
BRANDS["master-art"] = ("MTA", "Master Art")
COLORS = [
    ("sky", "ฟ้า", "Sky Blue", "#72C4DD", ["blue sky", "sky blue", "ฟ้า"]),
    ("pink", "ชมพู", "Pink", "#EF98C9", ["pink", "ชมพู"]),
    ("green", "เขียว", "Green", "#39ABB1", ["green", "เขียว"]),
    ("red", "แดง", "Red", "#E92C35", ["red", "แดง"]),
    ("peach", "พีช", "Peach", "#F8A66D", ["peach", "พีช"]),
    ("purple", "ม่วง", "Purple", "#9685B3", ["purple", "ม่วง"]),
    ("turquoise", "เทอร์ควอยซ์", "Turquoise", "#39ABB1", ["turquoise", "เทอร์ควอยซ์"]),
    ("black", "ดำ", "Black", "#30343C", ["black", "ดำ"]),
    ("brown", "น้ำตาล", "Brown", "#95694F", ["brown", "น้ำตาล"]),
    ("blue", "น้ำเงิน", "Blue", "#2255AA", ["blue", "น้ำเงิน"]),
    ("white", "ขาว", "White", "#FFFFFF", ["white", "ขาว"]),
    ("yellow", "เหลือง", "Yellow", "#F7D534", ["yellow", "เหลือง"]),
    ("orange", "ส้ม", "Orange", "#F8A66D", ["orange", "ส้ม"]),
    ("mint", "เขียวมิ้นท์", "Mint Green", "#78D1A2", ["mint green", "เขียวมิ้นท์"]),
    ("gray", "เทา", "Gray", "#9297A1", ["gray", "grey", "เทา"]),
]
# Exact PSD hashes for the six hand-calibrated SMOOTH sticker-removal profiles.
SMOOTH = {
    "peach": "332f9179ab5d0f9857db5e0ef29fec6344ca1c9562fd9b1059cf09662d1d930b",
    "sky": "3a94f857d2b20732acef67be2fbf64184299f76c6b4ef3317dac4718d317a887",
    "green": "47aa870cca670ebb27260e3fe8a914464905144bfff0aaf83236a5fc0ddaac63",
    "red": "422ea3d5eb61200b688af96b3c30ed1df1b7673cd41eec5ae41117ddc8da07ea",
    "pink": "5e2bd70af5197e6c4ad4fa4f72a6060bb2c887cc18f60917306ae65a08f54ed7",
    "purple": "fc48b172004db3181d311f271ef5b8dff332455256946dbc06d75d6a0974b6e0",
}
FORMATS = {".psd", ".png", ".jpg", ".jpeg", ".webp"}


def sha256(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def folder_identity(name, code, brand):
    m = re.fullmatch(rf"(?:{re.escape(code)}[-_])?(\d+)(?:_(.+))?", name, re.I)
    if not m:
        return None
    number, series = m.groups()
    series = re.sub(rf"^{re.escape(brand)}[_ ]+", "", series or "", flags=re.I)
    return f"{code}-{number}", number, series.replace("_", " ").strip().upper()


def parse_variant(path, code):
    stem = path.stem
    m = re.match(rf"^(?:{re.escape(code)}[-_])?(\d+[xX]*)(?:[_ -]|$)", stem, re.I)
    source_code = m.group(1) if m else ""
    tail = stem[m.end():] if m else stem
    tail = re.sub(r"\s+\d+(?:\.\d+)?\s*(?:mm)?$", "", tail, flags=re.I).strip()
    # Choose the longest suffix first (e.g. Mint Green before Green).
    matches = [(len(alias), c) for c in COLORS for alias in c[4]
               if re.search(r"(?:^|[ _-])" + re.escape(alias) + r"$", tail, re.I)]
    if matches:
        color, name, en, swatch, _ = max(matches, key=lambda x: x[0])[1]
    else:
        # Explicit final _colour also permits a new colour name, without inventing a SKU.
        name = tail.rsplit("_", 1)[-1].strip()
        if not name or ("_" not in stem and not m):
            raise ValueError(f"Cannot identify colour: {path.name}")
        color = "custom-" + hashlib.sha256(name.casefold().encode()).hexdigest()[:10]
        en, swatch = name, "#8CA0B5"
    variant = {"id": f"{source_code.lower() or 'unknown'}-{color}", "name": name,
               "en": en, "swatch": swatch, "sourceCode": source_code}
    if source_code.isdigit():
        variant["sku"] = source_code
    return color, variant


def make_preview(source, target):
    # PSD must be saved with its merged compatibility composite. Never alter the original.
    with Image.open(source) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    if not bbox:
        raise ValueError(f"Empty preview: {source}")
    # Opaque JPG/PNG can also include white padding inside their rectangular frame.
    source_frame = photo_frame(source)
    im = im.crop((max(bbox[0], source_frame["left"]), bbox[1], min(bbox[2], source_frame["right"]), bbox[3]))
    im.thumbnail((1260, 196), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (1300, 202))
    canvas.alpha_composite(im, ((1300-im.width)//2, (202-im.height)//2))
    target.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(target, "WEBP", quality=94, method=4)


def photo_frame(path):
    """Horizontal visible pen extent in source pixels, preserving the original vertical axis."""
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
    alpha = im.getchannel("A")
    if alpha.getextrema()[0] < 245:
        mask = alpha.point(lambda a: 255 if a > 20 else 0)
    else:
        rgb = im.convert("RGB")
        corners = [rgb.getpixel(p) for p in [(0, 0), (im.width-1, 0), (0, im.height-1), (im.width-1, im.height-1)]]
        bg = tuple(sorted(c[i] for c in corners)[1] for i in range(3))
        diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, bg))
        mask = ImageChops.lighter(ImageChops.lighter(*diff.split()[:2]), diff.split()[2]).point(lambda a: 255 if a > 20 else 0)
    bbox = mask.getbbox()
    left, right = (bbox[0], bbox[2]) if bbox and bbox[2]-bbox[0] >= im.width*.15 else (0, im.width)
    return dict(width=im.width, height=im.height, left=left, right=right)


def sources(folder):
    # Direct source files take precedence; master/ and web/ support code-first folders.
    files = [p for p in folder.iterdir() if p.is_file() and not p.name.startswith(".")
             and p.suffix.lower() in FORMATS]
    if not files:
        for sub in ("master", "web"):
            if (folder/sub).is_dir():
                files = [p for p in (folder/sub).iterdir() if p.is_file()
                         and not p.name.startswith(".") and p.suffix.lower() in FORMATS]
                if files:
                    break
    return sorted(files, key=lambda p: (p.suffix.lower() != ".psd", p.name.casefold()))


def build(root):
    products = []
    for slug, (code, brand) in BRANDS.items():
        base = root / "assets/products" / slug
        if not base.is_dir():
            continue
        folders = {}
        for folder in sorted(base.iterdir()):
            if not folder.is_dir() or folder.name.startswith("."):
                continue
            identity = folder_identity(folder.name, code, brand)
            if not identity:
                print(f"Skipped folder (expected SKU[_series]): {folder}")
                continue
            pid, number, series = identity
            # Prefer the named source folder over its code-only legacy companion.
            if pid not in folders or series:
                if pid in folders and folders[pid][2] and series:
                    raise ValueError(f"Duplicate model folders for {pid}")
                folders[pid] = (folder, number, series)
        for pid, (folder, number, series) in folders.items():
            # This is a manually curated legacy preview folder, not a source folder.
            if pid == "QTM-314231" and not series:
                continue
            files = sources(folder)
            if not files:
                continue
            variants = {}
            for source in files:
                color, variant = parse_variant(source, code)
                digest = sha256(source)
                if pid == "QTM-314231":
                    variant["id"] = color
                vid = variant["id"]
                if vid in variants:
                    # A PSD and exported image of the same colour are one variant.
                    if source.suffix.lower() != ".psd":
                        continue
                    raise ValueError(f"Duplicate PSD colour: {source}")
                curated = f"assets/products/quantum/QTM-314231/qtm_314231_{color}_side_web_v002.webp"
                if pid == "QTM-314231" and SMOOTH.get(color) == digest and (root/curated).is_file():
                    variant["photo"] = curated
                else:
                    photo = f"assets/generated-products/{pid}/{vid}.webp"
                    make_preview(source, root/photo)
                    variant["photo"] = f"{photo}?v={digest[:12]}-scale2"
                variant["photoFrame"] = photo_frame(root/variant["photo"].split("?")[0])
                variants[vid] = variant
            values = list(variants.values())
            if pid == "QTM-314231":
                order = ["sky", "pink", "green", "red", "peach", "purple"]
                values.sort(key=lambda v: order.index(v["id"]) if v["id"] in order else 99)
            nibs = {m.group(1) for p in files
                    if (m := re.search(r"(?<!\d)(\d+\.\d+)\s*(?:mm)?(?:$|[ _])", p.stem, re.I))}
            nib = next(iter(nibs))+" mm" if len(nibs)==1 else "รอยืนยันหัวปากกา"
            products.append(dict(id=pid, brand=brand, model=number, series=series,
                                 name=f"{brand} {series or number}", type="ปากกาเจล" if any("เจล" in p.name for p in files) else "ปากกา",
                                 nib=nib, printProcess="Silkscreen", lengthMm=140,
                                 printWidthMm=28.3, printHeightMm=4.5, previewOnly=True,
                                 verified=False, variants=values))
    manifest = "export const GENERATED_PRODUCTS = " + json.dumps(products, ensure_ascii=False, indent=2) + ";\n"
    (root/"generated-product-catalog.js").write_text(manifest, encoding="utf-8")
    index = root/"index.html"
    if index.exists():
        revision = hashlib.sha256(manifest.encode()).hexdigest()[:16]
        html = re.sub(r"generated-product-catalog\.js\?v=[a-zA-Z0-9_-]+",
                      f"generated-product-catalog.js?v={revision}", index.read_text(encoding="utf-8"))
        index.write_text(html, encoding="utf-8")
    print(f"Catalog: {len(products)} models / {sum(len(p['variants']) for p in products)} colours")
    return products


if __name__ == "__main__":
    build(Path(sys.argv[1] if len(sys.argv)>1 else ".").resolve())

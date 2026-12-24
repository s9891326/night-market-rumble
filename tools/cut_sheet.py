"""Turn a raw AGY image into a game-ready PNG and list it in assets/manifest.json.

  python tools/cut_sheet.py fighter boba   art/raw/boba.png
  python tools/cut_sheet.py stage   street art/raw/street.png

Fighter sheets are 3x3 poses on solid magenta. The magenta becomes transparent
and every pose is re-seated so that its feet touch the same line in its cell.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
CELL = 256


def drop_magenta(im):
    r, g, b = im.convert("RGB").split()
    # Magenta strength: how far both red and blue rise above green.
    strength = ImageChops.subtract(ImageChops.darker(r, b), g)
    alpha = strength.point(lambda v: 255 if v < 60 else 0 if v > 140 else round(255 * (140 - v) / 80))
    alpha = alpha.filter(ImageFilter.MinFilter(3))
    # Pull leftover pink out of the edge pixels.
    r, b = ImageChops.subtract(r, strength), ImageChops.subtract(b, strength)
    return Image.merge("RGBA", (r, g, b, alpha))


def cut_fighter(src, out):
    im = drop_magenta(src)
    cw, ch = im.width / 3, im.height / 3
    poses = []
    for i in range(9):
        x, y = i % 3, i // 3
        cell = im.crop((round(x * cw), round(y * ch), round((x + 1) * cw), round((y + 1) * ch)))
        box = cell.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
        if not box:
            sys.exit(f"Pose {i + 1} is empty; generate this sheet again.")
        if box[0] == 0 or box[2] == cell.width:
            print(f"warning: pose {i + 1} touches the edge of its cell and may be cut off")
        poses.append(cell.crop(box))
    # One scale for all poses, so the fighter does not change size while moving.
    scale = min((CELL - 24) / max(p.height for p in poses), (CELL - 8) / max(p.width for p in poses))
    sheet = Image.new("RGBA", (CELL * 3, CELL * 3))
    for i, p in enumerate(poses):
        p = p.resize((max(1, round(p.width * scale)), max(1, round(p.height * scale))), Image.LANCZOS)
        sheet.alpha_composite(p, ((i % 3) * CELL + (CELL - p.width) // 2, (i // 3 + 1) * CELL - 16 - p.height))
    sheet.save(out, optimize=True)


def cut_stage(src, out):
    im = src.convert("RGB")
    want = 1800 / 540
    if im.width / im.height > want:
        w = round(im.height * want)
        im = im.crop(((im.width - w) // 2, 0, (im.width + w) // 2, im.height))
    else:
        h = round(im.width / want)
        im = im.crop((0, (im.height - h) // 2, im.width, (im.height + h) // 2))
    im.resize((1800, 540), Image.LANCZOS).save(out, optimize=True)


def main():
    kind, name, raw = sys.argv[1:4]
    group = {"fighter": "fighters", "stage": "stages"}[kind]
    out = ROOT / "assets" / group / f"{name}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(raw) as src:
        (cut_fighter if kind == "fighter" else cut_stage)(src, out)
    path = ROOT / "assets" / "manifest.json"
    data = json.loads(path.read_text("utf-8"))
    data[group] = sorted({*data[group], name})
    path.write_text(json.dumps(data, indent=2) + "\n", "utf-8")
    print(f"ready: {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

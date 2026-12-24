"""Shrink the Huninn font to the characters this game uses.

  pip install fonttools brotli
  python tools/build-font.py Huninn-Regular.ttf

Run it again after adding new text. Missing characters fall back to a system font.
Get the source font from https://github.com/justfont/Huninn (SIL Open Font License).
"""
import sys
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
text = "".join(p.read_text("utf-8") for p in [ROOT / "index.html", *sorted((ROOT / "src").glob("*.js"))])
chars = {c for c in text if ord(c) > 32} | {chr(c) for c in range(32, 127)} | set("０１２３４５６７８９，。！？、：；「」（）")
out = ROOT / "assets/fonts/huninn-subset.woff2"
out.parent.mkdir(parents=True, exist_ok=True)
options = subset.Options(flavor="woff2", layout_features=["*"])
font = subset.load_font(sys.argv[1], options)
s = subset.Subsetter(options)
s.populate(unicodes=[ord(c) for c in chars])
s.subset(font)
subset.save_font(font, str(out), options)
print(f"{out.relative_to(ROOT)}: {len(chars)} characters, {out.stat().st_size // 1024} KB")

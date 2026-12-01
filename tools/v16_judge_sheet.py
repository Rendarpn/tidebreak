#!/usr/bin/env python3
"""Build the judge-view sheet for TIDEBREAK v16 (same layout as v15):
cover (1-build) fitted 768x432 on top, 3 small panels 256x144 in a
row below, dark background. Output 768x600 JPEG.
Source: screenshots/ (the v16 dossier files)."""
import os
from PIL import Image

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
OUT = os.path.join(ROOT, "docs", "evidence", "v16", "judge-view-sheet-v16.jpg")
os.makedirs(os.path.dirname(OUT), exist_ok=True)

sheet = Image.new("RGB", (768, 600), (10, 15, 30))
cover = Image.open(os.path.join(ROOT, "screenshots", "1-build.jpg")).convert("RGB")
cover = cover.resize((768, 432), Image.LANCZOS)
sheet.paste(cover, (0, 8))
for i, name in enumerate(["2-gather.jpg", "3-current.jpg", "4-night.jpg"]):
    im = Image.open(os.path.join(ROOT, "screenshots", name)).convert("RGB")
    im = im.resize((256, 144), Image.LANCZOS)
    sheet.paste(im, (i * 256, 448))
sheet.save(OUT, quality=88)
print("sheet:", OUT, sheet.size, os.path.getsize(OUT), "bytes")

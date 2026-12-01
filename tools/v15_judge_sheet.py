#!/usr/bin/env python3
"""Build the judge-view sheet for TIDEBREAK v15 (same layout as v14):
cover (1-build) fitted max 768x480 on top, 3 small panels 256x144 in a
row below, dark background. Output 768x600 JPEG."""
import os
from PIL import Image

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
OUT = os.path.join(ROOT, "docs", "evidence", "v15", "judge-view-sheet-v15.jpg")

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

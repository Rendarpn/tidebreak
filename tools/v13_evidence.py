#!/usr/bin/env python3
"""TIDEBREAK v13 evidence: promote the new 1-build.jpg to screenshots/,
300px judge-size version, zooms of the two v13 changes (shark silhouette +
night countdown chip), and a v12-vs-v13 build comparison.
Run after the v13 playtest: python3 tools/v13_evidence.py
Outputs to docs/evidence/v13/ (and screenshots/1-build.jpg).
"""
import os, shutil
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
V12 = os.path.join(ROOT, "docs", "evidence", "v12", "playtest")
V13 = os.path.join(ROOT, "docs", "evidence", "v13", "playtest")
OUT = os.path.join(ROOT, "docs", "evidence", "v13")
os.makedirs(OUT, exist_ok=True)
CAP = 262144


def load(p):
    im = Image.open(p)
    return im.convert("RGB") if im.mode != "RGB" else im


def font(sz):
    try:
        return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", sz)
    except Exception:
        return ImageFont.load_default()


def label_bar(w, text):
    bar = Image.new("RGB", (w, 34), (4, 18, 31))
    d = ImageDraw.Draw(bar)
    d.text((10, 6), text, fill=(255, 226, 122), font=font(20))
    return bar


def stack(top_img, top_label, bot_img, bot_label, out_path):
    w = 1280
    combo = Image.new("RGB", (w, 720 * 2 + 68))
    combo.paste(label_bar(w, top_label), (0, 0))
    combo.paste(top_img.resize((w, 720)), (0, 34))
    combo.paste(label_bar(w, bot_label), (0, 720 + 34))
    combo.paste(bot_img.resize((w, 720)), (0, 720 + 68))
    combo.save(out_path, quality=88)
    combo.resize((300, int(combo.height * 300 / combo.width))).save(
        out_path.replace(".jpg", "-300.jpg"), quality=85)
    print(out_path, combo.size)


# 1. promote the new cover shot (already < 256 KB at quality 85)
src = f"{V13}/1-build.jpg"
size = os.path.getsize(src)
assert size < CAP, f"1-build.jpg {size} bytes exceeds {CAP}"
shutil.copyfile(src, os.path.join(ROOT, "screenshots", "1-build.jpg"))
print("screenshots/1-build.jpg <-", src, size, "bytes")

b12, b13 = load(f"{V12}/1-build.jpg"), load(f"{V13}/1-build.jpg")

# 2. v12 vs v13 comparison (full + 300px)
stack(b12, "v12 BUILD — no shark, no countdown chip",
      b13, "v13 BUILD — distant shark silhouette + NIGHT IN 9H 13M chip",
      f"{OUT}/v13-compare-build.jpg")

# 3. zoom: shark silhouette area (x940..1210, y110..270), 3x upscale
shark = b13.crop((940, 110, 1210, 270)).resize((810, 480), Image.LANCZOS)
shark.save(f"{OUT}/v13-zoom-shark.jpg", quality=88)
print(f"{OUT}/v13-zoom-shark.jpg", shark.size)

# 4. zoom: countdown chip area (x990..1275, y5..125), 3x upscale
chip = b13.crop((990, 5, 1275, 125)).resize((855, 360), Image.LANCZOS)
chip.save(f"{OUT}/v13-zoom-chip.jpg", quality=88)
print(f"{OUT}/v13-zoom-chip.jpg", chip.size)

# 5. 300px judge-size version of the new cover shot
b13.resize((300, 169)).save(f"{OUT}/v13-1-build-300.jpg", quality=85)
print(f"{OUT}/v13-1-build-300.jpg")
print("done")

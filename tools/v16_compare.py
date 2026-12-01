#!/usr/bin/env python3
"""TIDEBREAK v16 evidence: v15-vs-v16 side-by-side for the three changed
shots (build score chip, gather jellyfish threat, night cone fade) — full
stacks + zoom crops of the changed areas + 300px judge-size versions.
Run after the v16 playtest: python3 tools/v16_compare.py
Outputs to docs/evidence/v16/.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
V15 = os.path.join(ROOT, "docs", "evidence", "v15", "playtest")
V16 = os.path.join(ROOT, "docs", "evidence", "v16", "playtest")
OUT = os.path.join(ROOT, "docs", "evidence", "v16")
os.makedirs(OUT, exist_ok=True)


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


def side_by_side(left_img, right_img, left_label, right_label, out_path, height=720):
    w_each = int(left_img.width * height / left_img.height)
    combo = Image.new("RGB", (w_each * 2 + 8, height + 34))
    combo.paste(label_bar(w_each, left_label), (0, 0))
    combo.paste(label_bar(w_each, right_label), (w_each + 8, 0))
    combo.paste(left_img.resize((w_each, height)), (0, 34))
    combo.paste(right_img.resize((w_each, height)), (w_each + 8, 34))
    combo.save(out_path, quality=88)
    combo.resize((300, int(combo.height * 300 / combo.width))).save(
        out_path.replace(".jpg", "-300.jpg"), quality=85)
    print(out_path, combo.size)


b15, b16 = load(f"{V15}/1-build.jpg"), load(f"{V16}/1-build.jpg")
g15, g16 = load(f"{V15}/2-gather.jpg"), load(f"{V16}/2-gather.jpg")
n15, n16 = load(f"{V15}/4-night.jpg"), load(f"{V16}/4-night.jpg")

stack(b15, "v15 BUILD — no score, no rank",
      b16, "v16 BUILD — SCORE 170 + RANK: DIVER chip (top)",
      f"{OUT}/v16-compare-build.jpg")
stack(g15, "v15 GATHER — jellyfish decorative only, no warning, no score",
      g16, "v16 GATHER — 3 jellyfish threat + JELLYFISH-AVOID warning + SCORE 455",
      f"{OUT}/v16-compare-gather.jpg")
stack(n15, "v15 NIGHT — beam + plankton run to the shark's nose",
      n16, "v16 NIGHT — beam dies ~72%, nose clean, eye still glowing",
      f"{OUT}/v16-compare-night.jpg")

# zoom: gather threat area (top-centre jelly + diver + warning), 2x-ish
gz15 = g15.crop((150, 100, 750, 400)).resize((1200, 600))
gz16 = g16.crop((150, 100, 750, 400)).resize((1200, 600))
side_by_side(gz15, gz16, "v15 GATHER (no threat)", "v16 GATHER (jellyfish + warning)",
             f"{OUT}/v16-zoom-gather-threat.jpg", height=600)

# zoom: night shark nose area — beam tip vs nose
nz15 = n15.crop((780, 240, 1240, 500)).resize((920, 520))
nz16 = n16.crop((780, 240, 1240, 500)).resize((920, 520))
side_by_side(nz15, nz16, "v15 NOSE (beam piles on nose)", "v16 NOSE (clean, beam ends early)",
             f"{OUT}/v16-zoom-night-nose.jpg", height=520)

# 300px judge-size versions of the three new dossier shots
for name in ["1-build", "2-gather", "4-night"]:
    load(f"{V16}/{name}.jpg").resize((300, 169)).save(f"{OUT}/v16-{name}-300.jpg", quality=85)
    print(f"{OUT}/v16-{name}-300.jpg")
print("done")

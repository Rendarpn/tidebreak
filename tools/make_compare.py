#!/usr/bin/env python3
"""Build evidence: side-by-side game-vs-concept per scene (full + 300px),
300px versions of gameplay shots, and a 2x2 gameplay montage.
Run after the playtest: python3 tools/make_compare.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
SS = os.path.join(ROOT, "screenshots")
EV = os.path.join(ROOT, "concepts", "evolution")
OUT = os.path.join(ROOT, "docs", "evidence")
os.makedirs(OUT, exist_ok=True)

PAIRS = [
    ("1-build.png", "ss3-v160.webp", "SCENE 1 — BUILD (12:34)"),
    ("2-gather.png", "ss1-v160.webp", "SCENE 2 — GATHER (13:24)"),
    ("3-current.png", "ss4-v161.webp", "SCENE 3 — CURRENT (15:40)"),
    ("4-night.png", "ss2-v160.webp", "SCENE 4 — NIGHT SHARK (21:47)"),
]

def load(p):
    im = Image.open(p)
    if im.mode != "RGB":
        im = im.convert("RGB")
    return im

def label(im, text):
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, im.width, 34], fill=(4, 18, 31))
    try:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
    except Exception:
        f = ImageFont.load_default()
    d.text((10, 6), text, fill=(255, 226, 122), font=f)
    return im

for game_file, concept_file, title in PAIRS:
    g = load(os.path.join(SS, game_file))
    c = load(os.path.join(EV, concept_file))
    w = 1280
    g = g.resize((w, 720)); c = c.resize((w, 720))
    combo = Image.new("RGB", (w, 720 * 2 + 68))
    combo.paste(label(Image.new("RGB", (w, 34), (4, 18, 31)), "CONCEPT (locked): " + title), (0, 0))
    combo.paste(c, (0, 34))
    combo.paste(label(Image.new("RGB", (w, 34), (4, 18, 31)), "GAMEPLAY: " + title), (0, 720 + 34))
    combo.paste(g, (0, 720 + 68))
    name = "compare-" + game_file.replace(".png", "")
    combo.save(os.path.join(OUT, name + ".png"), optimize=True)
    small = combo.resize((300, int(combo.height * 300 / combo.width)))
    small.save(os.path.join(OUT, name + "-300.png"), optimize=True)
    g300 = g.resize((300, 169))
    g300.save(os.path.join(OUT, game_file.replace(".png", "-300.png")), optimize=True)
    print(name, combo.size)

# 2x2 montage of the 4 gameplay shots
tiles = [load(os.path.join(SS, f)) for f, _, _ in PAIRS]
mont = Image.new("RGB", (1280, 720))
for i, t in enumerate(tiles):
    mont.paste(t.resize((640, 360)), ((i % 2) * 640, (i // 2) * 360))
mont.save(os.path.join(OUT, "montage-gameplay.png"), optimize=True)
mont.resize((600, 338)).save(os.path.join(OUT, "montage-gameplay-300.png"), optimize=True)
# title + victory 300px
for f in ["0-title.png", "5-victory.png"]:
    p = os.path.join(SS, f)
    if os.path.exists(p):
        im = load(p)
        im.resize((300, 169)).save(os.path.join(OUT, f.replace(".png", "-300.png")), optimize=True)
print("done")

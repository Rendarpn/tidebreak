#!/usr/bin/env python3
"""TIDEBREAK v12 evidence: v11-vs-v12 side-by-side for the two changed shots
(build menu + current diver), full + 300px + zoom crops of the changed areas.
Run after the v12 playtest: python3 tools/v12_compare.py
Outputs to docs/evidence/v12/.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
V11 = os.path.join(ROOT, "docs", "evidence", "v11", "playtest")
V12 = os.path.join(ROOT, "docs", "evidence", "v12", "playtest")
OUT = os.path.join(ROOT, "docs", "evidence", "v12")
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


b11, b12 = load(f"{V11}/1-build.jpg"), load(f"{V12}/1-build.jpg")
c11, c12 = load(f"{V11}/3-current.jpg"), load(f"{V12}/3-current.jpg")

stack(b11, "v11 BUILD — 1 item (AIR SHELTER only)",
      b12, "v12 BUILD — 3 items (SHELTER + OXYGEN TANK + SHARK REPELLENT)",
      f"{OUT}/v12-compare-build.jpg")
stack(c11, "v11 CURRENT — diver 280px, 9 arrows",
      c12, "v12 CURRENT — diver 364px (1.3x), 6 fainter arrows",
      f"{OUT}/v12-compare-current.jpg")

# zoom: build menu panel (x24..324, y180..600), 2x upscale
panel11 = b11.crop((24, 180, 324, 600)).resize((600, 840))
panel12 = b12.crop((24, 180, 324, 600)).resize((600, 840))
side_by_side(panel11, panel12, "v11 BUILD MENU", "v12 BUILD MENU (3 items)",
             f"{OUT}/v12-zoom-build-menu.jpg", height=840)

# zoom: current diver area (x400..900, y280..520), 2x upscale
div11 = c11.crop((400, 280, 900, 520)).resize((1000, 480))
div12 = c12.crop((400, 280, 900, 520)).resize((1000, 480))
side_by_side(div11, div12, "v11 DIVER (280px)", "v12 DIVER (364px, 1.3x)",
             f"{OUT}/v12-zoom-current-diver.jpg", height=480)

# 300px judge-size versions of the two new dossier shots
for name in ["1-build", "3-current"]:
    load(f"{V12}/{name}.jpg").resize((300, 169)).save(f"{OUT}/v12-{name}-300.jpg", quality=85)
    print(f"{OUT}/v12-{name}-300.jpg")
print("done")

#!/usr/bin/env python3
"""TIDEBREAK asset generator — paints 4 background plates + canonical sprites
from the locked concept palettes (SS1 v160, SS2 v160, SS3 v160, SS4 v161).
All art is original code-drawn (Pillow), derived from our own concept frames.
Run: ~/workspace/imgtools-venv/bin/python tools/gen_assets.py
"""
import math, random, os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "game", "assets")
os.makedirs(OUT, exist_ok=True)
W, H = 1280, 720
random.seed(7)

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def vgrad(size, top, mid, bot):
    w, h = size
    img = Image.new("RGB", size)
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = lerp(top, mid, t * 2) if t < 0.5 else lerp(mid, bot, (t - 0.5) * 2)
        for x in range(w):
            px[x, y] = c
    return img

def rays(d, n, x0, x1, col, alpha, spread=120):
    for _ in range(n):
        x = random.randint(x0, x1)
        wdt = random.randint(30, 110)
        poly = [(x, -10), (x + wdt, -10), (x + wdt + spread, H), (x + spread, H)]
        d.polygon(poly, fill=col + (alpha,))

def vignette(img, strength=90):
    ov = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(ov)
    d.ellipse([-W * 0.25, -H * 0.35, W * 1.25, H * 1.35], fill=255)
    ov = ov.filter(ImageFilter.GaussianBlur(120))
    black = Image.new("RGB", (W, H), (0, 10, 25))
    return Image.composite(img, black, ov.point(lambda v: 255 - int((255 - v) * strength / 255)))

def bubbles(d, n, y0=0, y1=H, x0=0, x1=W, rmax=9):
    for _ in range(n):
        x, y = random.randint(x0, x1), random.randint(y0, y1)
        r = random.randint(2, rmax)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(220, 245, 255, 140), width=2)
        d.ellipse([x - r * 0.4, y - r * 0.4, x, y], fill=(255, 255, 255, 160))

def seabed(d, y0, col, col2):
    d.polygon([(0, y0 + 40), (0, H), (W, H), (W, y0 - 10),
               (W * 0.7, y0 + 25), (W * 0.4, y0 - 5), (W * 0.15, y0 + 30)],
              fill=col + (255,))
    for _ in range(26):  # pebbles
        x, y = random.randint(0, W), random.randint(y0 + 30, H - 8)
        r = random.randint(4, 14)
        d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=col2 + (255,))
        d.ellipse([x - r * 0.6, y - r * 0.5, x, y], fill=(255, 255, 255, 40))

def rock(d, cx, cy, rw, rh, col, dark):
    d.ellipse([cx - rw, cy - rh, cx + rw, cy + rh], fill=col + (255,))
    d.ellipse([cx - rw * 0.85, cy - rh * 0.8, cx - rw * 0.15, cy - rh * 0.25],
              fill=(255, 255, 255, 22))
    d.ellipse([cx - rw * 0.45, cy + rh * 0.25, cx + rw * 0.7, cy + rh * 0.85],
              fill=dark + (200,))
    for _ in range(6):
        x, y = random.randint(cx - rw, cx + rw), random.randint(cy - rh, cy + rh)
        d.ellipse([x - 3, y - 2, x + 3, y + 2], fill=dark + (120,))

def grain(img, n=2600, alpha=26):
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(n):
        x, y = random.randint(0, W - 1), random.randint(0, H - 1)
        v = random.choice([(255, 255, 255), (0, 0, 0)])
        d.point((x, y), fill=v + (random.randint(8, alpha),))
    return img

def reef_silhouette(d, y0, col, alpha):
    x = -40
    while x < W + 40:
        wdt = random.randint(90, 200); hgt = random.randint(22, 48)
        d.ellipse([x, y0 + 90 - hgt, x + wdt, y0 + 90 + hgt * 0.4], fill=col + (alpha,))
        x += wdt - 30

def coral_fan(d, cx, cy, s, col):
    for a in range(-70, 71, 14):
        r = math.radians(a - 90)
        x2 = cx + math.cos(r) * s * random.uniform(0.8, 1.15)
        y2 = cy + math.sin(r) * s * random.uniform(0.8, 1.15)
        d.line([cx, cy, x2, y2], fill=col + (255,), width=max(3, s // 12))
        d.ellipse([x2 - 4, y2 - 4, x2 + 4, y2 + 4], fill=col + (255,))

def seaweed_blades(d, cx, base_y, n, hgt, col):
    for i in range(n):
        x = cx + (i - n // 2) * 14 + random.randint(-5, 5)
        sway = random.randint(-30, 30)
        pts = [(x, base_y), (x + sway * 0.4, base_y - hgt * 0.55),
               (x + sway, base_y - hgt)]
        d.line(pts, fill=col + (255,), width=7, joint="curve")
        d.ellipse([x + sway - 4, base_y - hgt - 6, x + sway + 4, base_y - hgt + 2],
                  fill=col + (255,))

def jelly(d, cx, cy, s, col):
    d.pieslice([cx - s, cy - s * 0.8, cx + s, cy + s * 0.4], 180, 360, fill=col + (200,))
    for i in range(6):
        x = cx - s * 0.7 + i * s * 0.28
        d.line([(x, cy + s * 0.2), (x + random.randint(-8, 8), cy + s * 1.5)],
               fill=col + (170,), width=3)

def plate_day():
    img = vgrad((W, H), (150, 215, 190), (60, 180, 190), (20, 110, 130)).convert("RGBA")
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    rays(d, 9, 80, 1150, (255, 240, 170), 46)
    d.rectangle([0, 0, W, 60], fill=(255, 250, 200, 60))
    img = Image.alpha_composite(img, ov)
    d = ImageDraw.Draw(img, "RGBA")
    seabed(d, 560, (214, 196, 150), (170, 150, 105))
    rock(d, 120, 585, 110, 45, (120, 115, 100), (85, 80, 70))
    rock(d, 1150, 600, 130, 55, (130, 120, 95), (90, 85, 70))
    rock(d, 640, 620, 150, 40, (140, 130, 100), (95, 88, 70))
    coral_fan(d, 90, 640, 70, (255, 120, 110))
    coral_fan(d, 1190, 630, 80, (255, 150, 90))
    coral_fan(d, 350, 650, 55, (200, 120, 220))
    coral_fan(d, 950, 645, 60, (255, 170, 120))
    seaweed_blades(d, 60, 690, 7, 150, (30, 160, 60))
    seaweed_blades(d, 1240, 690, 7, 170, (25, 150, 55))
    seaweed_blades(d, 480, 685, 5, 110, (40, 170, 70))
    seaweed_blades(d, 830, 685, 5, 100, (35, 165, 65))
    jelly(d, 300, 210, 42, (190, 140, 255))
    jelly(d, 380, 260, 34, (200, 150, 255))
    for _ in range(14):  # small fish silhouettes
        x, y = random.randint(500, 1250), random.randint(140, 320)
        s = random.randint(10, 22)
        d.ellipse([x, y - s * 0.35, x + s, y + s * 0.35], fill=(205, 225, 235, 220))
        d.polygon([(x + s * 0.85, y), (x + s + 9, y - s * 0.4), (x + s + 9, y + s * 0.4)], fill=(190, 210, 225, 220))
        d.ellipse([x + 3, y - 2, x + 7, y + 2], fill=(20, 30, 40, 255))
    reef_silhouette(d, 480, (20, 90, 105), 34)
    bubbles(d, 40, 100, 520)
    return vignette(grain(img.convert("RGB")), 55)

def plate_build():
    img = vgrad((W, H), (120, 200, 185), (70, 170, 175), (30, 110, 120)).convert("RGBA")
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    rays(d, 7, 200, 1000, (255, 235, 160), 40)
    img = Image.alpha_composite(img, ov)
    d = ImageDraw.Draw(img, "RGBA")
    seabed(d, 540, (222, 205, 160), (178, 158, 112))
    rock(d, 150, 600, 120, 45, (125, 118, 100), (88, 82, 70))
    rock(d, 1180, 610, 120, 50, (130, 122, 98), (90, 84, 70))
    coral_fan(d, 1150, 640, 55, (220, 110, 160))
    coral_fan(d, 180, 650, 50, (255, 150, 110))
    seaweed_blades(d, 90, 695, 5, 110, (35, 165, 65))
    seaweed_blades(d, 1210, 695, 5, 120, (30, 160, 60))
    seaweed_blades(d, 700, 690, 4, 80, (40, 170, 70))
    for _ in range(6):
        x, y = random.randint(350, 900), random.randint(180, 300)
        s = random.randint(10, 18)
        d.polygon([(x, y), (x + s, y - s * 0.35), (x + s, y + s * 0.35)], fill=(120, 170, 220, 230))
    reef_silhouette(d, 470, (25, 85, 95), 34)
    bubbles(d, 26, 120, 480)
    return vignette(grain(img.convert("RGB")), 55)

def plate_current():
    img = vgrad((W, H), (170, 215, 200), (60, 175, 185), (15, 95, 115)).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    # canyon walls left + right
    for (cx, cy, rw, rh, c) in [(60, 300, 150, 320, (105, 125, 105)), (80, 620, 180, 160, (95, 115, 95)),
                                (1230, 280, 140, 300, (110, 130, 105)), (1210, 640, 170, 150, (100, 118, 98))]:
        rock(d, cx, cy, rw, rh, c, (60, 75, 60))
    for _ in range(10):
        x = random.choice([random.randint(0, 200), random.randint(1080, 1280)])
        y = random.randint(60, 660)
        d.ellipse([x - 26, y - 14, x + 26, y + 14], fill=(140, 160, 110, 255))
    # painted current streaks (faint, animated arrows are sprites on top)
    for _ in range(26):
        x, y = random.randint(220, 1100), random.randint(120, 640)
        ln = random.randint(60, 170)
        d.line([(x, y), (x + ln, y + random.randint(-14, 26))], fill=(120, 240, 255, 60), width=5)
    seabed(d, 640, (200, 185, 140), (160, 140, 100))
    seaweed_blades(d, 300, 700, 4, 90, (30, 150, 60))
    bubbles(d, 30, 100, 560)
    return vignette(grain(img.convert("RGB")), 60)

def plate_night():
    img = vgrad((W, H), (6, 40, 62), (8, 55, 80), (3, 25, 45)).convert("RGBA")
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    # moon glow + beam
    d.ellipse([400, 0, 520, 120], fill=(240, 250, 255, 255))
    d.ellipse([415, 15, 505, 105], fill=(255, 255, 255, 255))
    d.polygon([(430, 100), (490, 100), (560, 720), (360, 720)], fill=(180, 220, 240, 26))
    img = Image.alpha_composite(img, ov)
    d = ImageDraw.Draw(img, "RGBA")
    seabed(d, 560, (45, 60, 70), (30, 42, 52))
    rock(d, 150, 610, 150, 55, (55, 68, 78), (30, 40, 50))
    rock(d, 1150, 615, 160, 55, (58, 70, 80), (32, 42, 52))
    rock(d, 700, 640, 170, 45, (50, 62, 72), (28, 38, 48))
    # glowing anemones
    for (cx, cy) in [(300, 640), (520, 660), (760, 650), (980, 660), (180, 670), (1120, 670)]:
        for a in range(0, 360, 30):
            r = math.radians(a)
            d.line([(cx, cy), (cx + math.cos(r) * 22, cy + math.sin(r) * 14)],
                   fill=(40, 230, 220, 220), width=3)
        d.ellipse([cx - 8, cy - 6, cx + 8, cy + 6], fill=(60, 255, 240, 255))
    jelly(d, 220, 300, 34, (60, 230, 255))
    jelly(d, 700, 210, 30, (70, 235, 255))
    jelly(d, 1050, 260, 38, (60, 230, 255))
    jelly(d, 1200, 430, 30, (70, 235, 255))
    jelly(d, 950, 470, 26, (60, 230, 255))
    for _ in range(60):  # plankton sparkles
        x, y = random.randint(0, W), random.randint(60, 560)
        d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(255, 230, 150, random.randint(90, 220)))
    reef_silhouette(d, 480, (10, 35, 55), 55)
    bubbles(d, 24, 120, 500)
    return vignette(grain(img.convert("RGB")), 110)

def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p, optimize=True)
    print(name, os.path.getsize(p) // 1024, "KB")

# ---- sprites (transparent) ----
def sprite_diver():
    S = Image.new("RGBA", (380, 200), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    NAVY = (24, 38, 66, 255); NAVY2 = (16, 28, 52, 255); YEL = (245, 200, 40, 255)
    SKIN = (210, 170, 130, 255)
    # back leg (upper), front leg (lower) — streamline, legs trailing left
    d.polygon([(150, 88), (70, 62), (28, 56), (32, 88), (95, 108), (150, 112)], fill=NAVY2)
    d.polygon([(150, 108), (80, 128), (36, 140), (42, 164), (100, 146), (155, 122)], fill=NAVY)
    # fins (yellow) at feet
    d.polygon([(30, 54), (0, 38), (2, 82), (36, 88)], fill=YEL)
    d.polygon([(40, 138), (4, 130), (8, 170), (46, 166)], fill=YEL)
    d.line([(32, 58), (6, 74)], fill=(180, 140, 10, 255), width=3)
    d.line([(40, 140), (12, 162)], fill=(180, 140, 10, 255), width=3)
    # torso (horizontal, head right)
    d.rounded_rectangle([140, 78, 285, 122], radius=20, fill=NAVY)
    d.rounded_rectangle([140, 78, 285, 96], radius=18, fill=(36, 56, 92, 255))
    # belt + buckle
    d.rectangle([205, 78, 218, 122], fill=(10, 18, 34, 255))
    d.rectangle([205, 92, 218, 108], fill=YEL)
    # yellow tank on back (top)
    d.rounded_rectangle([170, 52, 255, 80], radius=13, fill=YEL)
    d.rounded_rectangle([170, 52, 255, 64], radius=12, fill=(255, 225, 110, 255))
    d.rectangle([248, 58, 262, 74], fill=(120, 120, 120, 255))
    # arms reaching forward (right)
    d.polygon([(275, 92), (335, 78), (342, 90), (282, 106)], fill=NAVY)
    d.polygon([(278, 106), (330, 104), (336, 116), (282, 118)], fill=NAVY2)
    d.ellipse([330, 74, 352, 94], fill=SKIN)   # hand 1
    d.ellipse([328, 100, 350, 120], fill=SKIN)  # hand 2
    # flashlight in hand
    d.rounded_rectangle([338, 84, 366, 98], radius=5, fill=(40, 40, 40, 255))
    d.polygon([(366, 84), (378, 80), (378, 102), (366, 98)], fill=(255, 230, 130, 255))
    # head + mask (right end)
    d.ellipse([282, 76, 322, 118], fill=NAVY)
    d.rounded_rectangle([296, 82, 330, 106], radius=8, fill=(15, 20, 30, 255))  # mask
    d.rounded_rectangle([302, 87, 326, 101], radius=6, fill=(180, 225, 240, 255))  # glass
    d.ellipse([306, 90, 314, 98], fill=(255, 255, 255, 255))
    # regulator hose
    d.arc([250, 96, 300, 140], 0, 120, fill=(200, 200, 200, 255), width=3)
    # stitching dots along suit
    for x in range(150, 280, 14):
        d.ellipse([x, 112, x + 3, 115], fill=(245, 200, 40, 200))
    # contact shadow
    sh = Image.new("RGBA", (380, 200), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([90, 168, 330, 188], fill=(0, 0, 0, 70))
    S = Image.alpha_composite(sh, S)
    return S

def sprite_shark():
    S = Image.new("RGBA", (560, 230), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    BODY = (65, 90, 120, 255); BELLY = (168, 188, 205, 255); DARK = (40, 58, 80, 255)
    # tail (right)
    d.polygon([(430, 95), (520, 20), (535, 55), (500, 100), (540, 150), (520, 185), (445, 125)], fill=BODY)
    d.polygon([(430, 95), (520, 20), (535, 55), (500, 100)], fill=(75, 102, 132, 255))
    # body
    d.polygon([(60, 105), (150, 55), (330, 48), (450, 95), (440, 135), (300, 165), (150, 160), (70, 135)],
              fill=BODY)
    # belly
    d.polygon([(90, 125), (170, 148), (330, 150), (420, 122), (380, 140), (200, 162), (110, 150)],
              fill=BELLY)
    # dorsal fin
    d.polygon([(225, 52), (255, 5), (300, 50), (270, 58)], fill=DARK)
    # pectoral fin
    d.polygon([(230, 150), (265, 205), (300, 155)], fill=DARK)
    # gill slits
    for i, x in enumerate([150, 165, 180]):
        d.line([(x, 78), (x - 6, 128)], fill=(25, 40, 58, 255), width=5)
    # head / open jaw (left)
    d.polygon([(60, 105), (95, 82), (120, 100), (95, 128), (55, 128)], fill=BODY)
    # upper jaw + teeth
    d.polygon([(55, 108), (105, 96), (118, 112), (60, 122)], fill=(52, 72, 98, 255))
    for i in range(7):
        x = 62 + i * 8
        d.polygon([(x, 112), (x + 4, 112), (x + 2, 124)], fill=(255, 255, 255, 255))
    # lower jaw open
    d.polygon([(58, 126), (110, 122), (100, 152), (62, 148)], fill=(45, 62, 88, 255))
    for i in range(5):
        x = 66 + i * 8
        d.polygon([(x, 138), (x + 4, 138), (x + 2, 128)], fill=(255, 255, 255, 255))
    d.polygon([(62, 132), (96, 130), (88, 146)], fill=(150, 40, 50, 255))  # mouth interior
    # glowing eye
    d.ellipse([96, 84, 116, 102], fill=(255, 90, 20, 255))
    d.ellipse([101, 88, 111, 97], fill=(255, 220, 120, 255))
    d.ellipse([104, 90, 108, 94], fill=(60, 10, 0, 255))
    # speckles
    for _ in range(16):
        x, y = random.randint(150, 420), random.randint(70, 140)
        d.ellipse([x - 3, y - 2, x + 3, y + 2], fill=(30, 48, 68, 160))
    return S

def sprite_crab():
    S = Image.new("RGBA", (220, 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    R = (205, 70, 40, 255); RD = (160, 45, 25, 255)
    for i in range(3):  # legs each side
        y = 95 + i * 12
        d.line([(70, 95), (30, y)], fill=RD, width=8)
        d.line([(150, 95), (190, y)], fill=RD, width=8)
    # claws
    d.ellipse([28, 30, 66, 78], fill=R)
    d.ellipse([154, 30, 192, 78], fill=R)
    d.polygon([(40, 32), (58, 22), (62, 44)], fill=RD)
    d.polygon([(180, 32), (162, 22), (158, 44)], fill=RD)
    # body
    d.ellipse([62, 62, 158, 132], fill=R)
    d.ellipse([75, 70, 145, 105], fill=(230, 100, 55, 255))
    d.ellipse([88, 84, 100, 98], fill=(255, 255, 255, 255))
    d.ellipse([120, 84, 132, 98], fill=(255, 255, 255, 255))
    d.ellipse([91, 87, 97, 95], fill=(20, 20, 20, 255))
    d.ellipse([123, 87, 129, 95], fill=(20, 20, 20, 255))
    return S

def sprite_seaweed():
    S = Image.new("RGBA", (140, 180), (0, 0, 0, 0))
    d = ImageDraw.Draw(S, "RGBA")
    seaweed_blades(d, 70, 175, 6, 150, (35, 175, 70))
    seaweed_blades(d, 70, 175, 3, 110, (90, 210, 90))
    return S

def sprite_fish(color=(205, 225, 235, 255), belly=(255, 240, 160, 255)):
    S = Image.new("RGBA", (110, 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    d.polygon([(88, 30), (108, 10), (108, 50)], fill=(185, 205, 220, 255))
    d.ellipse([6, 10, 92, 50], fill=color)
    d.ellipse([6, 32, 92, 50], fill=(170, 195, 210, 255))
    d.ellipse([16, 22, 30, 36], fill=(255, 255, 255, 255))
    d.ellipse([20, 25, 27, 33], fill=(20, 20, 20, 255))
    d.arc([45, 12, 65, 48], 270, 90, fill=(120, 140, 155, 255), width=2)
    return S

def sprite_rock():
    S = Image.new("RGBA", (120, 90), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    d.polygon([(10, 75), (25, 30), (60, 12), (95, 28), (112, 70), (100, 82), (20, 84)], fill=(130, 125, 115, 255))
    d.polygon([(25, 30), (60, 12), (75, 40), (45, 48)], fill=(170, 165, 150, 255))
    return S

def sprite_metal():
    S = Image.new("RGBA", (120, 80), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    for i, y in enumerate([8, 30, 52]):
        d.rounded_rectangle([10, y, 110, y + 18], radius=4, fill=(120, 140, 160, 255) if i % 2 == 0 else (95, 115, 135, 255))
        d.ellipse([16, y + 5, 24, y + 13], fill=(60, 75, 90, 255))
        d.ellipse([96, y + 5, 104, y + 13], fill=(60, 75, 90, 255))
    return S

def sprite_rope():
    S = Image.new("RGBA", (120, 90), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    for r in [38, 28, 18]:
        d.ellipse([60 - r, 45 - r, 60 + r, 45 + r], outline=(150, 105, 55, 255), width=9)
    d.arc([22, 7, 98, 83], 200, 340, fill=(190, 140, 70, 255), width=4)
    return S

def sprite_ring():
    S = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    d = ImageDraw.Draw(S, "RGBA")
    d.ellipse([15, 15, 205, 205], outline=(255, 215, 80, 255), width=10)
    d.ellipse([28, 28, 192, 192], outline=(255, 245, 170, 160), width=4)
    for a in range(0, 360, 45):
        r = math.radians(a)
        x, y = 110 + math.cos(r) * 95, 110 + math.sin(r) * 95
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(255, 240, 150, 255))
    return S

def sprite_trap():
    S = Image.new("RGBA", (300, 230), (0, 0, 0, 0))
    d = ImageDraw.Draw(S)
    W_ = (150, 100, 45, 255); WD = (110, 70, 30, 255)
    d.polygon([(20, 60), (280, 40), (280, 200), (20, 210)], outline=W_, width=12)
    for x in range(40, 280, 40):
        d.line([(x, 55), (x, 205)], fill=W_, width=7)
    for y in range(80, 210, 30):
        d.line([(20, y), (280, y - 15)], fill=WD, width=4)
    d.polygon([(20, 60), (280, 40), (280, 200), (20, 210)], outline=(90, 55, 25, 255), width=3)
    return S

def sprite_shelter(open_top=True):
    S = Image.new("RGBA", (460, 300), (0, 0, 0, 0))
    d = ImageDraw.Draw(S, "RGBA")
    # warm glow inside
    d.ellipse([90, 90, 370, 290], fill=(255, 200, 90, 110))
    # dome arch (metal ribs)
    d.pieslice([30, 10, 430, 330], 180, 360, fill=(90, 115, 140, 255))
    d.pieslice([60, 40, 400, 330], 180, 360, fill=(255, 190, 80, 255))
    for a in range(180, 361, 30):
        r = math.radians(a)
        x1, y1 = 230 + math.cos(r) * 200, 170 + math.sin(r) * 160
        x2, y2 = 230 + math.cos(r) * 170, 170 + math.sin(r) * 135
        d.line([(x1, y1), (x2, y2)], fill=(60, 80, 105, 255), width=10)
    d.arc([30, 10, 430, 330], 180, 360, fill=(50, 70, 95, 255), width=8)
    # stone base
    for (x, y, r) in [(70, 265, 26), (120, 278, 30), (340, 278, 30), (395, 265, 26), (230, 285, 28)]:
        d.ellipse([x - r, y - r * 0.7, x + r, y + r * 0.7], fill=(150, 135, 105, 255))
    # bubbles rising from dome top
    for i, (bx, by, br) in enumerate([(230, 20, 10), (205, 45, 7), (258, 40, 8), (230, 60, 5)]):
        d.ellipse([bx - br, by - br, bx + br, by + br], outline=(255, 255, 255, 200), width=2)
    return S

def sprite_bubble():
    S = Image.new("RGBA", (90, 90), (0, 0, 0, 0))
    d = ImageDraw.Draw(S, "RGBA")
    d.ellipse([10, 10, 80, 80], outline=(220, 245, 255, 220), width=4)
    d.ellipse([24, 20, 44, 40], fill=(255, 255, 255, 180))
    return S

def sprite_jellyfish():
    S = Image.new("RGBA", (120, 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(S, "RGBA")
    jelly(d, 60, 55, 42, (70, 230, 255))
    return S

if __name__ == "__main__":
    save(plate_day(), "bg-day.png")
    save(plate_build(), "bg-build.png")
    save(plate_current(), "bg-current.png")
    save(plate_night(), "bg-night.png")
    for name, fn in [("diver", sprite_diver), ("shark", sprite_shark), ("crab", sprite_crab),
                     ("seaweed", sprite_seaweed), ("fish", sprite_fish), ("rock", sprite_rock),
                     ("metal", sprite_metal), ("rope", sprite_rope), ("ring", sprite_ring),
                     ("trap", sprite_trap), ("shelter", sprite_shelter), ("bubble", sprite_bubble),
                     ("jelly", sprite_jellyfish)]:
        save(fn(), f"{name}.png")
    print("done")

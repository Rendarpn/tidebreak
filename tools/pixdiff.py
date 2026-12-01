#!/usr/bin/env python3
"""Pixel-diff two JPEGs: count differing pixels, bounding box, save diff image.
Usage: pixdiff.py A B OUT"""
import sys
import numpy as np
from PIL import Image, ImageChops

a = Image.open(sys.argv[1]).convert("RGB")
b = Image.open(sys.argv[2]).convert("RGB")
assert a.size == b.size, (a.size, b.size)
diff = ImageChops.difference(a, b)
arr = np.asarray(diff).astype(int)
mask = (arr.max(axis=2) > 8)
n = int(mask.sum())
print(f"size={a.size} differing_pixels={n} ({100.0*n/mask.size:.3f}%)")
if n:
    ys, xs = np.where(mask)
    print(f"bbox x[{xs.min()},{xs.max()}] y[{ys.min()},{ys.max()}]")
    step = max(1, n // 20000)
    cells = sorted({(int(x) // 64, int(y) // 64) for x, y in zip(xs[::step], ys[::step])})
    print(f"sampled differing 64px cells: {cells}")
    red = Image.new("RGB", a.size, (255, 0, 0))
    mimg = Image.fromarray((mask * 255).astype("uint8"))
    base = a.copy()
    base.paste(red, mask=mimg)
    base.save(sys.argv[3], quality=90)
    print("diff image:", sys.argv[3])

#!/usr/bin/env python3
"""Multi-threshold pixel-diff like the v14 report: % pixels differing at
thresholds >8 / >30 / >60 per channel, plus strong-diff (>60) cell map
in 160x90 cells. Usage: multithresh.py A B"""
import sys
import numpy as np
from PIL import Image, ImageChops

a = Image.open(sys.argv[1]).convert("RGB")
b = Image.open(sys.argv[2]).convert("RGB")
assert a.size == b.size, (a.size, b.size)
diff = ImageChops.difference(a, b)
arr = np.asarray(diff).astype(int).max(axis=2)
tot = arr.size
for th in (8, 30, 60):
    n = int((arr > th).sum())
    print(f"th>{th}: {n} px ({100.0*n/tot:.2f}%)")
mask = arr > 60
if mask.sum():
    ys, xs = np.where(mask)
    cells = {}
    for x, y in zip(xs, ys):
        c = (int(x) // 160, int(y) // 90)
        cells[c] = cells.get(c, 0) + 1
    print("strong-diff 160x90 cells (top 15):", sorted(cells.items(), key=lambda kv: -kv[1])[:15])

#!/usr/bin/env python3
"""TIDEBREAK v11 fix 3: raise the shark mouth by DY sprite px.
Shift ALL pixels in the mouth box (x 30..345, y 225..475) up by DY, feathered.
No band fill — the vacated band goes transparent (front underside moves up
as one piece). The small dark pectoral fin below the jaw is restored from
the original so it stays put. Eye / teeth / gape size untouched.
Usage: v11_mouth.py <in.png> <out.png>
"""
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

DY = 26

def fix(path, out):
    im = Image.open(path).convert("RGBA")
    W, H = im.size
    arr = np.array(im).astype(np.float32)
    x0, x1, y0, y1 = 30, 345, 225, 475
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rectangle([x0, y0, x1, y1], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(6))
    m = np.array(mask).astype(np.float32) / 255.0
    shifted = np.zeros_like(arr)
    shifted[:-DY, :, :] = arr[DY:, :, :]
    out_arr = arr * (1 - m[:, :, None]) + shifted * m[:, :, None]
    fmask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(fmask).rectangle([45, 438, 165, 510], fill=255)
    fmask = fmask.filter(ImageFilter.GaussianBlur(5))
    fm = np.array(fmask).astype(np.float32) / 255.0
    out_arr = out_arr * (1 - fm[:, :, None]) + arr * fm[:, :, None]
    out_img = Image.fromarray(np.clip(out_arr, 0, 255).astype(np.uint8), "RGBA")
    out_img.save(out)
    print(out, out_img.size)

if __name__ == "__main__":
    fix(sys.argv[1], sys.argv[2])

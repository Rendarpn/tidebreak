#!/usr/bin/env python3
"""TIDEBREAK rebuild — chroma-key magenta sprite sheets -> transparent PNGs,
resize clean backgrounds -> 1280x720 JPG, make grain tile + contact shadow.
Sources: model-generated sheets in game/assets/media-generation-*.png
Outputs: game/assets/*.png (sprites) + bg-*.jpg (backgrounds).
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'assets')
ASSETS = os.path.normpath(ASSETS)
PY = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools')
MAGENTA = np.array([255.0, 0.0, 255.0])


def key_image(path):
    """Return RGBA array with magenta keyed out (feathered alpha + despill)."""
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    d = np.sqrt(((a - MAGENTA) ** 2).sum(axis=2))
    alpha = np.clip((d - 60.0) / (140.0 - 60.0), 0.0, 1.0)
    # despill: pull magenta fringe toward neutral green channel
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    f = alpha  # 1 = fully opaque (no despill), 0 = fully keyed
    r2 = g + (r - g) * f
    b2 = g + (b - g) * f
    rgb = np.stack([r2, g, b2], axis=2)
    # slight erosion of the hard mask to kill halo, then soften alpha
    hard = (alpha > 0.5)
    hard = ndimage.binary_erosion(hard, iterations=1)
    alpha = np.where(hard, alpha, alpha * 0.4)
    alpha_img = Image.fromarray((alpha * 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(0.8))
    alpha = np.asarray(alpha_img).astype(np.float32) / 255.0
    out = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA'), alpha


def components(alpha, min_area=1500):
    """Connected components of the opaque mask, sorted by left x. Returns bboxes."""
    lab, n = ndimage.label(alpha > 0.12)
    boxes = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) < min_area:
            continue
        boxes.append((xs.min(), ys.min(), xs.max(), ys.max(), len(xs)))
    boxes.sort(key=lambda b: b[0])
    return boxes


def crop_save(rgba, box, name, pad=6):
    x0, y0, x1, y1, _ = box
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
    x1 = min(rgba.width - 1, x1 + pad); y1 = min(rgba.height - 1, y1 + pad)
    out = rgba.crop((x0, y0, x1 + 1, y1 + 1))
    p = os.path.join(ASSETS, name)
    out.save(p)
    print(f'{name}: {out.size}  {os.path.getsize(p)//1024} KB')
    return out


def sheet(path, names):
    rgba, alpha = key_image(path)
    boxes = components(alpha)
    print(os.path.basename(path), '->', len(boxes), 'components')
    for b in boxes:
        print('   box', b)
    assert len(boxes) == len(names), f'{path}: {len(boxes)} != {len(names)}'
    for box, name in zip(boxes, names):
        crop_save(rgba, box, name)


def grid_sheet(path, names, cols=4, rows=3):
    """4x3 grid of icons: slice cells, trim each to its opaque bbox."""
    rgba, alpha = key_image(path)
    W, H = rgba.size
    cw, ch = W // cols, H // rows
    assert len(names) == cols * rows
    for idx, name in enumerate(names):
        cx, cy = idx % cols, idx // cols
        cell = rgba.crop((cx * cw, cy * ch, (cx + 1) * cw, (cy + 1) * ch))
        ca = np.asarray(cell)[..., 3]
        ys, xs = np.where(ca > 30)
        if len(xs) == 0:
            print('EMPTY CELL', name); continue
        pad = 10
        x0 = max(0, xs.min() - pad); y0 = max(0, ys.min() - pad)
        x1 = min(cell.width - 1, xs.max() + pad); y1 = min(cell.height - 1, ys.max() + pad)
        out = cell.crop((x0, y0, x1 + 1, y1 + 1))
        p = os.path.join(ASSETS, name)
        out.save(p)
        print(f'{name}: {out.size}  {os.path.getsize(p)//1024} KB')


def background(src, dst):
    im = Image.open(src).convert('RGB').resize((1280, 720), Image.LANCZOS)
    p = os.path.join(ASSETS, dst)
    im.save(p, quality=88)
    print(f'{dst}: {im.size}  {os.path.getsize(p)//1024} KB')


if __name__ == '__main__':
    # --- backgrounds (model-generated clean plates) ---
    background(os.path.join(ASSETS, 'media-generation-bg-day-clean-0-1dfde2fe-8210-4b08-a07b-3e1781633a0e.png'), 'bg-day.jpg')
    background(os.path.join(ASSETS, 'media-generation-bg-build-clean-0-3ad68b14-51e6-4b9d-b534-c600d1c9edaf.png'), 'bg-build.jpg')
    background(os.path.join(ASSETS, 'media-generation-bg-current-clean-0-58cae637-560f-4d18-8ff2-ed2a8ef5c63c.png'), 'bg-current.jpg')
    background(os.path.join(ASSETS, 'media-generation-bg-night-clean-0-91df3f22-2f4d-473d-8326-097af95bf944.png'), 'bg-night.jpg')
    # --- sprite sheets ---
    sheet(os.path.join(ASSETS, 'media-generation-sprite-diver-sheet-0-eab17733-3588-43bf-afd8-bf28d2e4063b.png'),
          ['diver-swim.png', 'diver-reach.png', 'diver-stand.png'])
    sheet(os.path.join(ASSETS, 'media-generation-sprite-shark-sheet-0-7348e39f-f2f8-401f-93d6-0d09e4acdc19.png'),
          ['shark-open.png', 'shark-half.png'])
    sheet(os.path.join(ASSETS, 'media-generation-sprite-crab-sheet-0-582e273c-bb42-4d5a-ad17-98a600bacd42.png'),
          ['crab.png'])
    sheet(os.path.join(ASSETS, 'media-generation-sprite-shelter-trap-0-3f221f73-3857-4f4e-8621-af23ac918516.png'),
          ['shelter.png', 'trap.png'])
    grid_sheet(os.path.join(ASSETS, 'media-generation-sprite-items-sheet-0-a73e3318-fa46-4825-9993-1eb5be524e56.png'),
               ['item-seaweed.png', 'item-fish.png', 'item-rock.png', 'item-metal.png',
                'item-rope.png', 'item-knife.png', 'item-medkit.png', 'item-trap.png',
                'item-flashlight.png', 'item-barrel.png', 'item-bread.png', 'item-hammer.png'])
    # --- grain tile (subtle, tiled over the whole frame in Phaser) ---
    rng = np.random.default_rng(7)
    noise = rng.normal(128, 14, (256, 256)).clip(0, 255).astype(np.uint8)
    g = Image.fromarray(noise, 'L').convert('RGBA')
    ga = np.asarray(g).copy(); ga[..., 3] = 255
    Image.fromarray(ga, 'RGBA').save(os.path.join(ASSETS, 'grain.png'))
    print('grain.png: 256x256')
    # --- soft contact shadow (radial ellipse) ---
    S = 256
    yy, xx = np.mgrid[0:S, 0:S]
    dx = (xx - S / 2) / (S / 2); dy = (yy - S / 2) / (S / 2)
    r2 = dx ** 2 + dy ** 2
    a = np.clip(1 - r2, 0, 1) ** 1.5 * 255
    sh = np.zeros((S, S, 4), dtype=np.uint8); sh[..., 3] = a.astype(np.uint8)
    Image.fromarray(sh, 'RGBA').save(os.path.join(ASSETS, 'shadow.png'))
    print('shadow.png: 256x256')
    print('DONE')

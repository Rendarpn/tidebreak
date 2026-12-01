#!/usr/bin/env python3
"""Split game/src/main.js (v13, single IIFE) into per-task classic-script modules.
Moves each top-level item WHOLE (code untouched except -2 space dedent of the
ex-IIFE level). Verifies by reconstruction: re-indenting every item in original
order must reproduce the original IIFE body byte-for-byte.
NOTE: the original `new Phaser.Game(config);` line rides inside the config
chunk — do NOT append a second one (two Game instances = two canvases).
"""
import re, os, sys

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
SRC = os.path.join(ROOT, "game/src/main.js")
OUT = os.path.join(ROOT, "game/src")

lines = open(SRC).read().split("\n")
assert lines[0].startswith("/* TIDEBREAK"), lines[0]
wrap_open = next(i for i, l in enumerate(lines) if l.strip() == "(function () {")
wrap_close = next(i for i, l in enumerate(lines) if l.strip() == "})();")
assert wrap_open == 12, wrap_open
header = lines[:wrap_open]  # original file header comment (lines 1-12)

anchor_re = re.compile(r"^  (?:function (\w+)|var (\w+))")
anchors = []
for i in range(wrap_open + 1, wrap_close):
    m = anchor_re.match(lines[i])
    if m:
        anchors.append((i, m.group(1) or m.group(2)))
names = [n for _, n in anchors]
assert len(names) == len(set(names)), "duplicate anchor names!"
print(f"anchors: {len(anchors)}")

def span_start(idx_pos):
    i = anchors[idx_pos][0]
    j = i
    while j - 1 >= 0 and lines[j - 1].startswith("  //"):
        j -= 1
    return j

starts = [span_start(k) for k in range(len(anchors))]
spans = {}
for k, (li, name) in enumerate(anchors):
    end = starts[k + 1] if k + 1 < len(anchors) else wrap_close
    spans[name] = (starts[k], end)

covered = []
for k, (li, name) in enumerate(anchors):
    s, e = spans[name]
    covered.extend(range(s, e))
body_start = wrap_open + 2  # skip '(function(){' and "'use strict';"
assert covered[0] == body_start, (covered[0], body_start)
assert covered == list(range(body_start, wrap_close)), "gap/overlap in coverage!"

def dedent(ls):
    out = []
    for l in ls:
        if l.startswith("  "):
            out.append(l[2:])
        else:
            assert l == "", repr(l)
            out.append(l)
    return out

def item_lines(name):
    s, e = spans[name]
    return dedent(lines[s:e])

# reconstruction check (BEFORE writing): raw spans in ORIGINAL order,
# re-indented, must equal original IIFE body lines[body_start:wrap_close]
recon = []
for _, n in anchors:
    s, e = spans[n]
    for l in lines[s:e]:
        recon.append(("  " + l[2:]) if l.startswith("  ") else l)
orig = lines[body_start:wrap_close]
if recon != orig:
    for i, (a, b) in enumerate(zip(recon, orig)):
        if a != b:
            print(f"first diff at body line {i}: recon={a!r} orig={b!r}")
            break
    print(f"lengths recon={len(recon)} orig={len(orig)}")
    raise SystemExit("RECONSTRUCTION MISMATCH")
print("reconstruction: OK — items re-assemble to the original IIFE body exactly")

FILES = {
    "state.js":    (["G", "MODES", "W", "params", "DEBUG",
                    "scene", "hud", "keys", "vel", "diverHome", "trapLabel", "plankton"],
                   "// TIDEBREAK — state: canvas size, URL params, game state G, scene tables,\n"
                   "// shared scene-object handles. Loaded FIRST; every other module reads these.\n"),
    "crafting.js": (["BUILD_ITEMS", "BUILD_ROWS", "costStr", "canAfford", "isBuilt",
                    "haveStr", "missingStr", "buildSelected"],
                   "// TIDEBREAK — crafting: build-menu recipes (BUILD_ITEMS) + cost/afford/build.\n"),
    "audio.js":    (["AC", "beep", "sfx", "ambStarted", "startAmbience", "setAmbienceMuted"],
                   "// TIDEBREAK — audio: synthesized SFX (beep/sfx) + underwater ambience pad.\n"),
    "world.js":    (["preload", "panel", "bar", "makeText", "fitIcon",
                    "clearSceneObjects", "addItem", "setDiverPose", "clamp", "dist", "fmt"],
                   "// TIDEBREAK — world: asset preload, drawing helpers, scene-object helpers.\n"),
    "hud.js":      (["buildHUD", "reg", "makeHotbar", "showHUD", "drawHotbar", "drawHUD",
                    "showTitle", "showEnd", "toast"],
                   "// TIDEBREAK — hud: per-scene HUD build/draw, title + end screens, toasts.\n"),
    "player.js":   (["startGame"],
                   "// TIDEBREAK — player: startGame (scene entry, diver spawn, per-scene setup).\n"),
    "build.js":    (["setupBuild", "refreshBuildPanel"],
                   "// TIDEBREAK — build: BUILD scene setup (dome, trap, materials, bg shark).\n"),
    "gather.js":   (["setupGather"],
                   "// TIDEBREAK — gather: GATHER scene setup (12 seaweed tufts + crab).\n"),
    "current.js":  (["setupCurrent"],
                   "// TIDEBREAK — current: CURRENT scene setup (3 flow items + flow arrows).\n"),
    "night.js":    (["setupNight"],
                   "// TIDEBREAK — night: NIGHT scene setup (moon, flashlight cone, shark, safe zone, radar).\n"),
    "input.js":    (["nearestItem", "onInteract", "collect", "completeObjective",
                    "checkObjective", "nextMode"],
                   "// TIDEBREAK — input: E/click interaction, collection, objectives, scene flow.\n"),
    "loop.js":     (["update"],
                   "// TIDEBREAK — loop: per-frame update (movement, poses, O2, shark AI, cone).\n"),
    "main.js":     (["config", "create"],
                   "// TIDEBREAK — main (bootstrap): Phaser config, scene create, game start.\n"
                   "// Loaded LAST; all other modules are already defined when this runs.\n"
                   "// NOTE: `new Phaser.Game(config);` is the last line of the config chunk\n"
                   "// (moved whole from the original) — exactly ONE Game instance.\n"),
}

assigned = [n for (ns, _) in FILES.values() for n in ns]
assert sorted(assigned) == sorted(names), (
    "assignment mismatch", set(names) - set(assigned), set(assigned) - set(names))

ORDER = ["state.js", "crafting.js", "audio.js", "world.js", "hud.js", "player.js",
         "build.js", "gather.js", "current.js", "night.js", "input.js", "loop.js",
         "main.js"]

for fname in ORDER:
    ns, head = FILES[fname]
    chunks = []
    for n in ns:
        ls = item_lines(n)
        while ls and ls[-1] == "":
            ls.pop()
        chunks.append(ls)
    body = []
    for c in chunks:
        body.extend(c)
        body.append("")
    while body and body[-1] == "":
        body.pop()
    text = head + "'use strict';\n\n" + "\n".join(body) + "\n"
    if fname == "state.js":
        text = "\n".join(header) + "\n" + text
    open(os.path.join(OUT, fname), "w").write(text)
    print(f"{fname}: {len(ns)} items, {text.count(chr(10))} lines")

idx = os.path.join(ROOT, "game/index.html")
html = open(idx).read()
tags = "".join(f'<script src="./src/{f}"></script>\n' for f in ORDER)
old = '<script src="./src/main.js"></script>\n'
assert old in html, "index.html already has v14 tags (restore it from git first)"
html = html.replace(old, tags)
open(idx, "w").write(html)
print("index.html: script tags updated")
print("new Phaser.Game count in src/:", sum(
    open(os.path.join(OUT, f)).read().count("new Phaser.Game(config);") for f in ORDER))

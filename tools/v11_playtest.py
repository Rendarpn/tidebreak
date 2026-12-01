#!/usr/bin/env python3
"""Playwright playtest for TIDEBREAK v2: plays build->gather->current->night with REAL
E-key collection (diver teleported next to each item via debug tp, then E pressed),
screenshots each scene + victory, reports console errors.
Usage: python3 playtest.py [port]
"""
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8907"
ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
OUT = os.path.join(ROOT, "docs", "evidence", "v11", "playtest")
os.makedirs(OUT, exist_ok=True)

srv = subprocess.Popen([sys.executable, "-m", "http.server", PORT, "--bind", "127.0.0.1"],
                       cwd=os.path.join(ROOT, "game"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.path.expanduser("~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome"),
                              args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html?debug=1", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f"{OUT}/0-title.jpg", type="jpeg", quality=85)
        print("title ok, __tidebreak:", pg.evaluate("!!window.__tidebreak"))

        def mode(): return pg.evaluate("window.__tidebreak.state.mode")
        def wait_mode(m, timeout=40):
            for _ in range(int(timeout*2)):
                if mode()==m: return True
                pg.wait_for_timeout(500)
            return False
        def st(): return pg.evaluate("({m: window.__tidebreak.state.mode, o2: window.__tidebreak.state.o2, hp: window.__tidebreak.state.health, sw: window.__tidebreak.state.seaweed, rock: window.__tidebreak.state.rock, metal: window.__tidebreak.state.metal, rope: window.__tidebreak.state.rope, got: window.__tidebreak.state.currentGot, dist: window.__tidebreak.state.sharkDist, speed: window.__tidebreak.state.speed, shelter: window.__tidebreak.state.shelter})")

        def collect_at(x, y):
            pg.evaluate(f"window.__tidebreak.tp({x},{y})")
            pg.wait_for_timeout(120)
            pg.keyboard.press("e")
            pg.wait_for_timeout(150)

        # --- ENTER GAME (build) ---
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(2200)
        print("build entry:", st())
        # collect all 12 materials with real E presses (hotbar then shows x6/x4/x2 like the kit)
        for (x, y) in [(200,600),(300,630),(880,620),(180,540),(1080,590),(430,610),
                       (350,560),(760,640),(980,560),(520,640),(420,580),(850,580)]:
            collect_at(x, y)
        print("after materials:", st())
        # stand in the shelter (stand pose, BUILD READY) for the shot, then build
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.evaluate("window.__tidebreak.state.msgT = 0.01")
        pg.wait_for_timeout(400)
        pg.screenshot(path=f"{OUT}/1-build.jpg", type="jpeg", quality=85)
        # go to shelter, press E to build roof
        collect_at(640, 470)
        pg.keyboard.press("e"); pg.wait_for_timeout(400)
        print("after build E:", st())
        print("wait gather:", wait_mode("gather"), "mode:", mode())

        # --- GATHER ---
        print("gather entry:", st())
        # collect 11/12 first so the shot shows real progress (kit: 12/12)
        for (x, y) in [(420,480),(520,560),(760,470),(880,560),(1010,480),(300,420),
                       (620,590),(1120,560),(180,520),(700,420),(940,640)]:
            collect_at(x, y)
        print("after 11 seaweed:", st())
        # re-centre + swim right/up so the diver faces right, diagonal like the kit
        pg.evaluate("window.__tidebreak.tp(640,330)")
        pg.wait_for_timeout(150)
        pg.keyboard.down("d"); pg.wait_for_timeout(500); pg.keyboard.up("d")
        pg.keyboard.down("w"); pg.wait_for_timeout(300); pg.keyboard.up("w")
        pg.evaluate("window.__tidebreak.state.msgT = 0.01")
        pg.wait_for_timeout(150)
        pg.screenshot(path=f"{OUT}/2-gather.jpg", type="jpeg", quality=85)
        for _round in range(2):
            for (x, y) in [(420,480),(520,560),(760,470),(880,560),(1010,480),(300,420),
                           (620,590),(1120,560),(180,520),(700,420),(940,640),(560,470)]:
                collect_at(x, y)
            if pg.evaluate("window.__tidebreak.state.seaweed")>=12: break
        print("after seaweed:", st())
        print("wait current:", wait_mode("current"), "mode:", mode())

        # --- CURRENT ---
        print("current entry:", st())
        pg.keyboard.down("d"); pg.wait_for_timeout(700); pg.keyboard.up("d")
        pg.screenshot(path=f"{OUT}/3-current.jpg", type="jpeg", quality=85)
        for (x, y) in [(1020,300),(1010,470),(1080,600)]:
            collect_at(x, y)
        print("after current items:", st())
        print("wait night:", wait_mode("night"), "mode:", mode())

        # --- NIGHT: swim to safe zone with real keys ---
        print("night entry:", st())
        pg.wait_for_timeout(600)
        pg.screenshot(path=f"{OUT}/4-night.jpg", type="jpeg", quality=85)
        # swim down-left toward safe zone (150,600) from (330,360) with real keys
        pg.keyboard.down("a"); pg.keyboard.down("s")
        reached = False
        for _ in range(60):
            pg.wait_for_timeout(500)
            if mode() == "victory":
                reached = True; break
        pg.keyboard.up("a"); pg.keyboard.up("s")
        print("after escape:", st(), "reached:", reached)
        pg.wait_for_timeout(1000)
        print("final mode:", mode())
        pg.screenshot(path=f"{OUT}/5-victory.jpg", type="jpeg", quality=85)
        b.close()
finally:
    srv.terminate()
print("CONSOLE ERRORS:", json.dumps(errors, indent=1) if errors else "NONE")
print("screenshots in", OUT)

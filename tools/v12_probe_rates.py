#!/usr/bin/env python3
"""Focused v12 rate probe: measures O2 drain and shark approach per GAME
second (playSecs), with and without the two new build items — the headless
clock runs ~1:30 slow (dt clamps), so wall time is meaningless here.
Usage: python3 -u tools/v12_probe_rates.py [port]
"""
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8910"
ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
srv = subprocess.Popen([sys.executable, "-m", "http.server", PORT, "--bind", "127.0.0.1"],
                       cwd=os.path.join(ROOT, "game"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
errors = []
results = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.path.expanduser("~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome"),
                              args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html?debug=1", wait_until="networkidle")
        pg.wait_for_timeout(2500)

        def st():
            return pg.evaluate("({m: window.__tidebreak.state.mode, ps: window.__tidebreak.state.playSecs, o2: window.__tidebreak.state.o2, dist: window.__tidebreak.state.sharkDist, o2tank: window.__tidebreak.state.o2Tank, repel: window.__tidebreak.state.repel})")

        def check(name, cond):
            print(("PASS " if cond else "FAIL ") + name, flush=True)
            results.append(cond)

        def rate(key, wait_game=1.5, timeout_wall=180):
            a = st()
            t_end = time.time() + timeout_wall
            while time.time() < t_end:
                pg.wait_for_timeout(1000)
                c = st()
                dg = c["ps"] - a["ps"]
                if dg >= wait_game:
                    return (a[key] - c[key]) / dg, dg
            return None, 0

        pg.keyboard.press("Enter")
        pg.wait_for_timeout(2000)
        print("build entry:", st(), flush=True)

        # --- O2 drain WITHOUT tank: expect ~0.22 / game-s ---
        pg.evaluate("window.__tidebreak.set('o2', 80)")
        r0, dg0 = rate("o2")
        print(f"drain NO tank: {r0 if r0 is None else round(r0, 3)}/game-s over {dg0:.2f} game-s (expect ~0.22)", flush=True)
        check("drain no-tank ~0.22 (0.18..0.26)", r0 is not None and 0.18 <= r0 <= 0.26)

        # --- build O2 TANK via debug materials + real E at the dome ---
        pg.evaluate("window.__tidebreak.set('metal', 2)")
        pg.evaluate("window.__tidebreak.set('rope', 1)")
        pg.keyboard.press("2")
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.wait_for_timeout(300)
        pg.keyboard.press("e")
        pg.wait_for_timeout(500)
        print("tank built:", st(), flush=True)
        check("o2tank flag true", st()["o2tank"] is True)
        pg.evaluate("window.__tidebreak.set('o2', 80)")
        r1, dg1 = rate("o2")
        print(f"drain WITH tank: {r1 if r1 is None else round(r1, 3)}/game-s over {dg1:.2f} game-s (expect ~0.154)", flush=True)
        check("drain with tank ~0.154 (0.11..0.20)", r1 is not None and 0.11 <= r1 <= 0.20)
        if r0 and r1:
            print(f"drain ratio tank/no-tank: {r1/r0:.2f} (expect ~0.70)", flush=True)
            check("drain ratio ~0.7 (0.55..0.85)", 0.55 <= r1 / r0 <= 0.85)

        # --- build SHARK REPELLENT, then night: expect ~0.97 m/game-s ---
        pg.evaluate("window.__tidebreak.set('fish', 2)")
        pg.evaluate("window.__tidebreak.set('metal', 2)")
        pg.keyboard.press("3")
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.wait_for_timeout(300)
        pg.keyboard.press("e")
        pg.wait_for_timeout(500)
        print("repel built:", st(), flush=True)
        check("repel flag true", st()["repel"] is True)
        pg.evaluate("window.__tidebreak.goto('night')")
        pg.wait_for_timeout(1500)
        r2, dg2 = rate("dist")
        print(f"shark WITH repel: {r2 if r2 is None else round(r2, 3)} m/game-s over {dg2:.2f} game-s (expect ~0.97)", flush=True)
        check("shark with repel ~0.97 (0.7..1.25)", r2 is not None and 0.7 <= r2 <= 1.25)

        # --- baseline: fresh build (flags reset) -> night without repel ---
        pg.evaluate("window.__tidebreak.goto('build')")
        pg.wait_for_timeout(1000)
        print("after reset:", st(), flush=True)
        check("flags reset after goto build", st()["repel"] is False and st()["o2tank"] is False)
        pg.evaluate("window.__tidebreak.goto('night')")
        pg.wait_for_timeout(1500)
        r3, dg3 = rate("dist")
        print(f"shark NO repel: {r3 if r3 is None else round(r3, 3)} m/game-s over {dg3:.2f} game-s (expect ~1.61)", flush=True)
        check("shark no-repel ~1.61 (1.35..1.90)", r3 is not None and 1.35 <= r3 <= 1.90)
        if r2 and r3:
            print(f"shark ratio repel/no-repel: {r2/r3:.2f} (expect ~0.60)", flush=True)
            check("shark ratio ~0.6 (0.45..0.75)", 0.45 <= r2 / r3 <= 0.75)
        b.close()
finally:
    srv.terminate()
print("CONSOLE ERRORS:", json.dumps(errors) if errors else "NONE", flush=True)
print("PROBE:", "ALL PASS" if results and all(results) else f"{sum(results)}/{len(results)} pass", flush=True)

#!/usr/bin/env python3
"""Minimal baseline: shark approach rate with NO repellent (fresh browser,
goto night directly). Expect ~1.61 m/game-s (100 px/s / 62 px/m).
Usage: python3 -u tools/v12_probe_baseline.py [port]
"""
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8911"
ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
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
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(1500)
        pg.evaluate("window.__tidebreak.goto('night')")
        pg.wait_for_timeout(1500)
        print("night entry:", pg.evaluate("({m: window.__tidebreak.state.mode, repel: window.__tidebreak.state.repel})"), flush=True)
        a = pg.evaluate("({ps: window.__tidebreak.state.playSecs, d: window.__tidebreak.state.sharkDist})")
        t_end = time.time() + 300
        rate, dg = None, 0
        while time.time() < t_end:
            pg.wait_for_timeout(1000)
            c = pg.evaluate("({ps: window.__tidebreak.state.playSecs, d: window.__tidebreak.state.sharkDist})")
            dg = c["ps"] - a["ps"]
            if dg >= 1.0:
                rate = (a["d"] - c["d"]) / dg
                break
        print(f"shark NO repel: {rate if rate is None else round(rate, 3)} m/game-s over {dg:.2f} game-s (expect ~1.61)", flush=True)
        print(("PASS " if rate is not None and 1.35 <= rate <= 1.90 else "FAIL ") + "shark no-repel ~1.61", flush=True)
        b.close()
finally:
    srv.terminate()
print("CONSOLE ERRORS:", json.dumps(errors) if errors else "NONE", flush=True)

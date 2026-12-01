#!/usr/bin/env python3
"""TIDEBREAK v11 night capture: load ?scene=night, screenshot at 2.5s (long
cone, kit composition) and at 7s (shark close, mouth open) into
docs/evidence/v11/. Reports console errors."""
import sys, subprocess, time, os
from playwright.sync_api import sync_playwright

ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
OUT = os.path.join(ROOT, "docs", "evidence", "v11")
os.makedirs(OUT, exist_ok=True)

srv = subprocess.Popen([sys.executable, "-m", "http.server", "8913", "--bind", "127.0.0.1"],
                       cwd=os.path.join(ROOT, "game"),
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.path.expanduser("~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome"),
                              args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        pg.goto("http://127.0.0.1:8913/index.html?debug=1&scene=night", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        print("mode:", pg.evaluate("window.__tidebreak.state.mode"),
              "dist:", pg.evaluate("window.__tidebreak.state.sharkDist"))
        pg.screenshot(path=f"{OUT}/v11-night.jpg", type="jpeg", quality=88)
        pg.wait_for_timeout(4500)
        print("close mode:", pg.evaluate("window.__tidebreak.state.mode"),
              "dist:", pg.evaluate("window.__tidebreak.state.sharkDist"),
              "hp:", pg.evaluate("window.__tidebreak.state.health"))
        pg.screenshot(path=f"{OUT}/v11-night-close.jpg", type="jpeg", quality=88)
        b.close()
finally:
    srv.terminate()
print("errors:", errs if errs else "NONE")

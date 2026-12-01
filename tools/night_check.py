#!/usr/bin/env python3
"""Quick single-scene shot: load ?scene=night, wait, screenshot to /tmp/night-check.jpg"""
import sys, subprocess, time
from playwright.sync_api import sync_playwright

srv = subprocess.Popen([sys.executable, "-m", "http.server", "8913", "--bind", "127.0.0.1"],
                       cwd="/home/hatch/workspace/makefun/tidebreak/game",
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome",
                              args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        pg.goto("http://127.0.0.1:8913/index.html?debug=1&scene=night", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        print("mode:", pg.evaluate("window.__tidebreak.state.mode"))
        pg.screenshot(path="/tmp/night-check.jpg", type="jpeg", quality=88)
        print("errors:", errs if errs else "NONE")
        b.close()
finally:
    srv.terminate()

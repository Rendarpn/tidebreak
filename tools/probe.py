#!/usr/bin/env python3
"""Quick probe: does Enter / click start the game? Prints mode + console errors."""
import sys, subprocess, time
from playwright.sync_api import sync_playwright

srv = subprocess.Popen([sys.executable, "-m", "http.server", "8911", "--bind", "127.0.0.1"],
                       cwd="/home/hatch/workspace/makefun/tidebreak/game",
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome",
                              args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        pg.goto("http://127.0.0.1:8911/index.html?debug=1", wait_until="networkidle")
        pg.wait_for_timeout(2000)
        print("mode before:", pg.evaluate("window.__tidebreak.state.mode"))
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(1500)
        print("mode after Enter:", pg.evaluate("window.__tidebreak.state.mode"))
        pg.mouse.click(640, 360)
        pg.wait_for_timeout(1000)
        print("mode after click:", pg.evaluate("window.__tidebreak.state.mode"))
        print("errors:", errs if errs else "NONE")
        b.close()
finally:
    srv.terminate()

import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
PORT="8911"
srv = subprocess.Popen([sys.executable, "-m", "http.server", PORT, "--bind", "127.0.0.1"],
                       cwd=os.path.join(os.path.expanduser("~/workspace/makefun/tidebreak"), "game"),
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.path.expanduser("~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome"), args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html?debug=1", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        print("__tidebreak:", pg.evaluate("!!window.__tidebreak"), "mode:", pg.evaluate("window.__tidebreak.state.mode"))
        pg.screenshot(path="docs/evidence/v14/quick-title.jpg", type="jpeg", quality=85)
        pg.keyboard.press("Enter"); pg.wait_for_timeout(2200)
        print("mode after Enter:", pg.evaluate("window.__tidebreak.state.mode"))
        pg.screenshot(path="docs/evidence/v14/quick-build.jpg", type="jpeg", quality=85)
        print("errors:", errs if errs else "NONE")
        b.close()
finally:
    srv.terminate()

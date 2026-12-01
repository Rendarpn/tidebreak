import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
PORT="8912"
srv = subprocess.Popen([sys.executable, "-m", "http.server", PORT, "--bind", "127.0.0.1"],
                       cwd=os.path.join(os.path.expanduser("~/workspace/makefun/tidebreak"), "game"),
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.path.expanduser("~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome"), args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.goto(f"http://127.0.0.1:{PORT}/index.html?debug=1", wait_until="networkidle")
        pg.wait_for_timeout(2000)
        info = pg.evaluate("""() => {
          const c = document.querySelector('canvas');
          const r = c.getBoundingClientRect();
          return {innerW: innerWidth, innerH: innerHeight, dpr: devicePixelRatio,
                  canvasW: c.width, canvasH: c.height, rectW: r.width, rectH: r.height,
                  rectTop: r.top, rectLeft: r.left, scrollH: document.documentElement.scrollHeight,
                  bodyH: document.body.scrollHeight, wrapH: document.getElementById('wrap').getBoundingClientRect().height,
                  canvases: document.querySelectorAll('canvas').length};
        }""")
        print(json.dumps(info, indent=1))
        b.close()
finally:
    srv.terminate()

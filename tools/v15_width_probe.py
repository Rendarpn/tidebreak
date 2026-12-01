#!/usr/bin/env python3
"""v15 quick width probe: load build scene, collect all materials via debug,
measure HUD text right edges + screenshot. Fast check before full playtest."""
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8911"
ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
OUT = os.path.join(ROOT, "docs", "evidence", "v15")
srv = subprocess.Popen([sys.executable, "-m", "http.server", PORT, "--bind", "127.0.0.1"],
                       cwd=os.path.join(ROOT, "game"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.path.expanduser("~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome"),
                              args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html?debug=1", wait_until="networkidle")
        pg.wait_for_timeout(2000)
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(1500)
        pg.evaluate("window.__tidebreak.collectAll()")
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.evaluate("window.__tidebreak.state.msgT = 0.01")
        pg.wait_for_timeout(400)
        probe = pg.evaluate("""(() => {
          const T = window.hud.build.t;
          const out = {};
          ['rowTitle','rowCost','rowFx','rowHave'].forEach(k => {
            out[k] = T[k].map(t => Math.round(t.x + t.width));
          });
          out.banner1 = Math.round(T.nightChip1.x - T.nightChip1.width/2) + '..' + Math.round(T.nightChip1.x + T.nightChip1.width/2);
          out.banner2 = Math.round(T.nightChip2.x - T.nightChip2.width/2) + '..' + Math.round(T.nightChip2.x + T.nightChip2.width/2);
          return out;
        })()""")
        print("width probe (row box ends 314, panel 324, banner 340..840):", json.dumps(probe))
        # also measure titles WITH the built checkmark (build all 3, re-probe)
        pg.evaluate("window.__tidebreak.set('o2', 50)")
        pg.keyboard.press("2"); pg.wait_for_timeout(150)
        pg.keyboard.press("e"); pg.wait_for_timeout(300)
        pg.keyboard.press("3"); pg.wait_for_timeout(150)
        pg.keyboard.press("e"); pg.wait_for_timeout(300)
        pg.keyboard.press("1"); pg.wait_for_timeout(150)
        probe2 = pg.evaluate("""(() => {
          const T = window.hud.build.t;
          return { rowTitle: T.rowTitle.map(t => Math.round(t.x + t.width)),
                   rowHave: T.rowHave.map(t => Math.round(t.x + t.width)),
                   state: { o2tank: window.__tidebreak.state.o2Tank, repel: window.__tidebreak.state.repel } };
        })()""")
        print("after building tank+repel (titles gain checkmark):", json.dumps(probe2))
        pg.screenshot(path=f"{OUT}/probe-build.jpg", type="jpeg", quality=85)
        print("console errors:", errs if errs else "NONE")
        b.close()
finally:
    srv.terminate()

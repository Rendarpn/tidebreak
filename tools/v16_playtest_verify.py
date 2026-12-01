#!/usr/bin/env python3
"""Playwright playtest for TIDEBREAK v14 (refactor): plays build->gather->current->night with REAL
E-key collection (diver teleported next to each item via debug tp, then E pressed),
verifies ALL THREE build-menu items work (O2 tank +30% & slower drain, Shark
Repellent slows the night shark, shelter completes + transitions), screenshots
each scene + victory, reports console errors.
Usage: python3 v13_playtest.py [port]
"""
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8909"
ROOT = os.path.expanduser("~/workspace/makefun/tidebreak")
OUT = os.path.join(ROOT, "docs", "evidence", "v16", "playtest")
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
        def st(): return pg.evaluate("({m: window.__tidebreak.state.mode, ps: window.__tidebreak.state.playSecs, o2: window.__tidebreak.state.o2, hp: window.__tidebreak.state.health, sw: window.__tidebreak.state.seaweed, fish: window.__tidebreak.state.fish, rock: window.__tidebreak.state.rock, metal: window.__tidebreak.state.metal, rope: window.__tidebreak.state.rope, got: window.__tidebreak.state.currentGot, dist: window.__tidebreak.state.sharkDist, speed: window.__tidebreak.state.speed, shelter: window.__tidebreak.state.shelter, sel: window.__tidebreak.state.buildSel, o2tank: window.__tidebreak.state.o2Tank, repel: window.__tidebreak.state.repel, score: window.__tidebreak.state.score})")
        def game_rate(key, wait_game=2.0, timeout_wall=60):
            """Sample `key` per GAME second (playSecs), robust to the slow
            headless clock (dt clamps make wall time meaningless here).
            Returns (rate, d_game_secs) or (None, 0) on timeout."""
            a = st()
            t_end = time.time() + timeout_wall
            while time.time() < t_end:
                pg.wait_for_timeout(1000)
                b = st()
                dg = b["ps"] - a["ps"]
                if dg >= wait_game:
                    return ((a[key] - b[key]) / dg, dg)
            return (None, 0)
        def check(name, cond):
            print(("PASS " if cond else "FAIL ") + name)
            return cond
        results = []

        def collect_at(x, y):
            pg.evaluate(f"window.__tidebreak.tp({x},{y})")
            pg.wait_for_timeout(120)
            pg.keyboard.press("e")
            pg.wait_for_timeout(150)

        # --- ENTER GAME (build) ---
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(2200)
        print("build entry:", st())
        # collect all 17 materials with real E presses (v13: 6 rock / 8 metal / 3 rope)
        for (x, y) in [(200,600),(300,630),(880,620),(180,540),(1080,590),(430,610),
                       (350,560),(760,640),(980,560),(520,640),(420,580),(850,580),
                       (1170,560),(1210,650),(1000,670),(860,690),(1120,670)]:
            collect_at(x, y)
        print("after materials:", st())
        s = st()
        results.append(check("materials 6 rock / 8 metal / 3 rope", s["rock"]==6 and s["metal"]==8 and s["rope"]==3))
        results.append(check("v16 score after 17 materials = 170", s["score"]==170))
        # stand in the shelter (stand pose, all 3 rows READY) for the cover shot
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.evaluate("window.__tidebreak.state.msgT = 0.01")
        pg.wait_for_timeout(400)
        # v15: text-width probe — row box is x34..314, panel x24..324,
        # banner x340..840; report any text whose right edge overflows.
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
        # v16: score-chip width probe — score/rank text must stay inside
        # its panel (build 846..1006, gather 1020..1264, current 330..500, night 398..560)
        probe = pg.evaluate("""(() => {
          const out = {};
          ['build','gather','current','night'].forEach(m => {
            const T = window.hud[m].t;
            out[m] = { score: Math.round(T.score.x + T.score.width), rank: Math.round(T.rank.x + T.rank.width),
                       scoreTxt: T.score.text, rankTxt: T.rank.text };
          });
          return out;
        })()""")
        print("v16 score-chip probe (right edges; build<=1006 gather<=1264 current<=500 night<=560):", json.dumps(probe))
        results.append(check("score chips inside panels",
            probe["build"]["score"]<=1006 and probe["build"]["rank"]<=1006 and
            probe["gather"]["score"]<=1264 and probe["gather"]["rank"]<=1264 and
            probe["current"]["score"]<=500 and probe["current"]["rank"]<=500 and
            probe["night"]["score"]<=560 and probe["night"]["rank"]<=560))
        pg.screenshot(path=f"{OUT}/1-build.jpg", type="jpeg", quality=85)
        # --- v12: selection via CLICK on row 3, then via keys ---
        pg.mouse.click(174, 455)  # repel row (y 412..498)
        pg.wait_for_timeout(200)
        results.append(check("click row 3 selects repel (sel==2)", st()["sel"]==2))
        pg.keyboard.press("2")
        pg.wait_for_timeout(200)
        results.append(check("key 2 selects o2 tank (sel==1)", st()["sel"]==1))
        # --- v12: build OXYGEN TANK (metal 2 + rope 1), O2 50 -> 80 ---
        pg.evaluate("window.__tidebreak.set('o2', 50)")
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.wait_for_timeout(150)
        pg.keyboard.press("e"); pg.wait_for_timeout(400)
        s = st()
        print("after o2 tank build:", s)
        results.append(check("o2 tank built (flag, o2 50->80, metal 8->6, rope 3->2)",
                             s["o2tank"] and abs(s["o2"]-80) < 1.5 and s["metal"]==6 and s["rope"]==2))
        results.append(check("v16 score after o2 tank = 220", s["score"]==220))
        # --- v12: O2 drain 30% slower, measured per GAME second (headless
        # clock runs slow: dt clamps, so wall time is meaningless here).
        # Tank rate should be ~0.154/s (0.22 * 0.7), no-tank ~0.22/s. ---
        pg.evaluate("window.__tidebreak.set('o2', 80)")
        rate, dg = game_rate("o2", 2.0, 60)
        print(f"o2 drain check: {rate if rate is None else round(rate, 3)}/game-s over {dg:.2f} game-s (tank expects ~0.154)")
        results.append(check("o2 drain slowed (~0.10..0.20/game-s with tank)", rate is not None and 0.10 <= rate <= 0.20))
        # --- v12: build SHARK REPELLENT (fish 2 + metal 2) ---
        pg.keyboard.press("3")
        pg.wait_for_timeout(200)
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.wait_for_timeout(150)
        pg.keyboard.press("e"); pg.wait_for_timeout(400)
        s = st()
        print("after repellent build:", s)
        results.append(check("repellent built (flag, fish 3->1, metal 6->4)",
                             s["repel"] and s["fish"]==1 and s["metal"]==4))
        results.append(check("v16 score after repellent = 270", s["score"]==270))
        # --- v12: build SHELTER via mouse click on the BUILD button ---
        pg.keyboard.press("1")
        pg.wait_for_timeout(200)
        results.append(check("key 1 selects shelter (sel==0)", st()["sel"]==0))
        pg.evaluate("window.__tidebreak.tp(600,440)")
        pg.wait_for_timeout(150)
        pg.mouse.click(174, 527)  # BUILD button (44..304, 506..548)
        pg.wait_for_timeout(400)
        s = st()
        print("after shelter build (button click):", s)
        results.append(check("shelter built (3/3, rock/metal/rope spent)",
                             s["shelter"]==3 and s["rock"]==0 and s["metal"]==0 and s["rope"]==0))
        results.append(check("v16 score after shelter = 345 (270+50 build+25 scene)", s["score"]==345))
        print("wait gather:", wait_mode("gather"), "mode:", mode())

        # --- GATHER ---
        print("gather entry:", st())
        # collect 11/12 first so the shot shows real progress (kit: 12/12)
        for (x, y) in [(420,480),(520,560),(760,470),(880,560),(1010,480),(300,420),
                       (620,590),(1120,560),(180,520),(700,420),(940,640)]:
            collect_at(x, y)
        print("after 11 seaweed:", st())
        s = st()
        results.append(check("v16 score after 11 seaweed = 455 (345+110)", s["score"]==455))
        # v16: gather dossier shot — diver parked just under the top-centre
        # jellyfish (640,180 bobbing): warning text must be visible, the
        # jelly flashing, no sting yet (dist ~62-98 > 55 sting radius)
        pg.evaluate("window.__tidebreak.tp(640,260)")
        pg.wait_for_timeout(600)
        warn = pg.evaluate("({vis: window.jellyWarn ? window.jellyWarn.visible : null, txt: window.jellyWarn ? window.jellyWarn.text : null, hp: window.__tidebreak.state.health})")
        print("jelly warning probe (diver at 640,260):", json.dumps(warn))
        results.append(check("v16 jelly warning visible near jellyfish", warn["vis"]==True and "JELLYFISH" in (warn["txt"] or "")))
        pg.screenshot(path=f"{OUT}/2-gather.jpg", type="jpeg", quality=85)
        # v16: STING test — teleport ONTO the jellyfish, health must drop
        # exactly 5 (92 -> 87), then a second immediate touch must NOT
        # hurt again (1 s cooldown)
        hp0 = pg.evaluate("window.__tidebreak.state.health")
        pg.evaluate("window.__tidebreak.tp(640,180)")
        pg.wait_for_timeout(700)
        hp1 = pg.evaluate("window.__tidebreak.state.health")
        print(f"sting test: hp {hp0} -> {hp1} (expect -5)")
        results.append(check("v16 jelly sting -5 HP", abs((hp0-hp1)-5) < 0.6))
        pg.evaluate("window.__tidebreak.tp(640,330)")  # flee before the 1 s cooldown expires
        pg.wait_for_timeout(400)
        hp2 = pg.evaluate("window.__tidebreak.state.health")
        results.append(check("v16 sting cooldown (no 2nd hit within 1 s)", abs(hp2-hp1) < 0.6))
        pg.wait_for_timeout(300)
        for _round in range(2):
            for (x, y) in [(420,480),(520,560),(760,470),(880,560),(1010,480),(300,420),
                           (620,590),(1120,560),(180,520),(700,420),(940,640),(560,470)]:
                collect_at(x, y)
            if pg.evaluate("window.__tidebreak.state.seaweed")>=12: break
        print("after seaweed:", st())
        # NOTE: the sweep also grabs the crab (+10, +3 food — it sits 72 px
        # from the (180,520) tuft, inside E range), so the real total is 500
        results.append(check("v16 score after gather = 500 (455+10+25 scene+10 crab)", st()["score"]==500))
        print("wait current:", wait_mode("current"), "mode:", mode())

        # --- CURRENT ---
        print("current entry:", st())
        pg.keyboard.down("d"); pg.wait_for_timeout(700); pg.keyboard.up("d")
        pg.screenshot(path=f"{OUT}/3-current.jpg", type="jpeg", quality=85)
        for (x, y) in [(1020,300),(1010,470),(1080,600)]:
            collect_at(x, y)
        print("after current items:", st())
        results.append(check("v16 score after current = 555 (500+30+25 scene)", st()["score"]==555))
        print("wait night:", wait_mode("night"), "mode:", mode())

        # --- NIGHT: v12 repellent check, per GAME second (slow headless
        # clock: wall time is meaningless). Shark should close ~0.97 m per
        # game-s (60 px/s / 62 px/m), not ~1.61 m (100 px/s, no repellent). ---
        print("night entry:", st())
        pg.wait_for_timeout(600)
        pg.screenshot(path=f"{OUT}/4-night.jpg", type="jpeg", quality=85)
        rate, dg = game_rate("dist", 2.0, 60)
        print(f"repellent check: shark closes {rate if rate is None else round(rate, 3)} m/game-s over {dg:.2f} game-s (repel expects ~0.97, no-repel ~1.61)")
        results.append(check("shark slower with repellent (0.6..1.3 m/game-s)", rate is not None and 0.6 <= rate <= 1.3))
        # swim down-left toward safe zone (150,600) from (330,360) with real keys
        pg.keyboard.down("a"); pg.keyboard.down("s")
        reached = False
        for _ in range(60):
            pg.wait_for_timeout(500)
            if mode() == "victory":
                reached = True; break
        pg.keyboard.up("a"); pg.keyboard.up("s")
        print("after escape:", st(), "reached:", reached)
        results.append(check("VICTORY reached", reached and mode()=="victory"))
        results.append(check("v16 final score = 580 (555+25 night) MASTER DIVER", st()["score"]==580))
        pg.wait_for_timeout(1000)
        print("final mode:", mode())
        pg.screenshot(path=f"{OUT}/5-victory.jpg", type="jpeg", quality=85)
        b.close()
finally:
    srv.terminate()
print("CONSOLE ERRORS:", json.dumps(errors, indent=1) if errors else "NONE")
print("V16 CHECKS:", "ALL PASS" if results and all(results) else f"{sum(results)}/{len(results)} pass")
print("screenshots in", OUT)

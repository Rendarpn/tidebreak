/* TIDEBREAK — The Last Light  (REBUILD v2, 1 Des 2026)
 * Underwater survival, DAY 3. Four composed scenes (locked concept frames):
 *  1 BUILD  12:34 — finish the Air Shelter (rock x6 / metal x4 / rope x2)
 *  2 GATHER 13:24 — collect seaweed 12/12 (+ crab)
 *  3 CURRENT 15:40 — ride the 3.4 kn current, grab 3 items in the flow
 *  4 NIGHT  21:47 — shark hunt, escape to the SAFE ZONE
 * Visuals v2: backgrounds are clean painterly plates re-drawn by an image
 * model from the locked concept paintings (ss1-v160..ss4-v161); sprites are
 * chroma-keyed from model-drawn magenta sheets of the same diver/shark/crab.
 * Gameplay logic is unchanged from v1 (verified full playthrough, 0 errors).
 * No network at runtime: Phaser is vendored, all art is local.
 */
(function () {
  'use strict';
  var W = 1280, H = 720;
  var params = new URLSearchParams(location.search);
  var DEBUG = params.get('debug') === '1' || params.get('scene') !== null;

  // ---------------- state ----------------
  var G = {
    mode: 'title',            // title | build | gather | current | night | victory | gameover
    o2: 75, health: 90, hunger: 60, food: 12,
    seaweed: 3, fish: 3, crab: 0, rock: 0, metal: 0, rope: 0,
    shelter: 2, trapFish: 3, currentGot: 0, currentNeed: 3,
    buildSel: 0, o2Tank: false, repel: false,
    depth: -18, speed: 0, sharkDist: 12, time: '12:34',
    elapsed: 0, playSecs: 0, muted: false, startedAt: 0,
    msg: '', msgT: 0, buildOpen: true, riding: false, safe: false,
    trapTimer: 0, biteCd: 0, shakeT: 0, transitioning: false
  };

  var MODES = {
    build:   { bg: 'bg-build',   time: '12:34', depth: -18, o2: 75, health: 90, temp: 24, kn: 0.8,
               quest: 'FINISH THE AIR SHELTER', next: 'NEXT: GATHER SEAWEED', title: 'DAY 3 \u2022 12:34 \u2014 BUILD THE SHELTER',
               tint: 0xfff0c8, flip: true },
    gather:  { bg: 'bg-day',     time: '13:24', depth: -18, o2: 72, health: 92, temp: 28, kn: 1.2,
               quest: 'GATHER SEAWEED \u2014 12 TUFTS', next: 'NEXT: RIDE THE CURRENT \u2192', title: 'DAY 3 \u2022 13:24 \u2014 GATHER',
               tint: 0xffffff, flip: true },
    current: { bg: 'bg-current', time: '15:40', depth: -42, o2: 64, health: 85, temp: 9, kn: 3.4,
               quest: 'RIDE THE CURRENT \u2192', next: 'NEXT: SURVIVE THE NIGHT', title: 'DAY 3 \u2022 15:40 \u2014 THE CURRENT',
               tint: 0xd8f4ff, flip: false },
    night:   { bg: 'bg-night',   time: '21:47', depth: -32, o2: 34, health: 78, temp: 14, kn: 0.6,
               quest: 'SURVIVE THE NIGHT', next: 'REACH THE SAFE ZONE', title: 'DAY 3 \u2022 21:47 \u2014 NIGHT SHARK',
               tint: 0xbfd9ff, flip: true }
  };

  // ---------------- build menu items (v12) ----------------
  // Three craftable answers to the deep's dangers. Costs use the materials
  // already scattered in the build scene (extra metal/rope pickups were
  // added in setupBuild so all three are buildable in one run:
  // shelter 6/4/2 + tank 2/1 + repellent 2 fish/2 metal = 8 metal, 3 rope).
  var BUILD_ITEMS = [
    { key: 'shelter', name: 'AIR SHELTER', cost: [['rock', 6], ['metal', 4], ['rope', 2]], fx: 'Air pocket: +25% O2, refill inside' },
    { key: 'o2tank', name: 'OXYGEN TANK', cost: [['metal', 2], ['rope', 1]], fx: 'O2 +30% now, drain 30% slower' },
    { key: 'repel', name: 'SHARK REPELLENT', cost: [['fish', 2], ['metal', 2]], fx: 'Shark hunts 40% slower at night' }
  ];
  var BUILD_ROWS = [228, 320, 412]; // shared by HUD text + draw + click zones
  function costStr(it) { return it.cost.map(function (c) { return c[0].toUpperCase() + ' \u00D7' + c[1]; }).join('   '); }
  function canAfford(it) { return it.cost.every(function (c) { return G[c[0]] >= c[1]; }); }
  function isBuilt(key) {
    if (key === 'shelter') return G.shelter >= 3;
    if (key === 'o2tank') return G.o2Tank;
    if (key === 'repel') return G.repel;
    return false;
  }
  function haveStr(it) {
    return it.cost.map(function (c) { return c[0].toUpperCase() + ' ' + G[c[0]] + '/' + c[1]; }).join('   ') +
      ((canAfford(it) && !isBuilt(it.key)) ? '  \u2713 READY' : '');
  }
  function missingStr(it) {
    return it.cost.filter(function (c) { return G[c[0]] < c[1]; })
      .map(function (c) { return c[0].toUpperCase() + ' \u00D7' + (c[1] - G[c[0]]); }).join(' + ');
  }
  // Build the selected menu item (E at the dome, or click on BUILD).
  // Shelter keeps its old behaviour exactly (complete + transition);
  // the two new items apply a real, lasting effect and stay in build.
  function buildSelected() {
    var it = BUILD_ITEMS[G.buildSel];
    if (isBuilt(it.key)) { toast(it.name + ' already built'); return false; }
    if (!canAfford(it)) { toast('Need ' + missingStr(it) + ' for ' + it.name); return false; }
    it.cost.forEach(function (c) { G[c[0]] -= c[1]; });
    if (it.key === 'shelter') {
      G.shelter = 3;
      G.o2 = Math.min(100, G.o2 + 25);
      sfx('build');
      toast('AIR SHELTER COMPLETE! +25% OXYGEN \u2014 air pocket restored');
      refreshBuildPanel();
      G.transitioning = true;
      scene.time.delayedCall(1200, function () { nextMode(); });
      return true;
    }
    if (it.key === 'o2tank') {
      G.o2Tank = true;
      G.o2 = Math.min(100, G.o2 + 30);
      sfx('build');
      toast('OXYGEN TANK INSTALLED! +30% O2, drain 30% slower');
    }
    if (it.key === 'repel') {
      G.repel = true;
      sfx('build');
      toast('SHARK REPELLENT DEPLOYED! Shark hunts 40% slower');
    }
    refreshBuildPanel();
    return true;
  }

  // ---------------- audio (synthesized, no files) ----------------
  var AC = null;
  function beep(freq, dur, type, vol) {
    if (G.muted) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.08, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
      o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
    } catch (e) { /* audio unavailable — game continues silently */ }
  }
  function sfx(kind) {
    if (kind === 'pick') { beep(660, 0.12, 'sine', 0.09); setTimeout(function () { beep(880, 0.14, 'sine', 0.09); }, 70); }
    if (kind === 'build') { beep(220, 0.2, 'square', 0.06); setTimeout(function () { beep(330, 0.25, 'square', 0.06); }, 120); }
    if (kind === 'alarm') { beep(180, 0.3, 'sawtooth', 0.07); }
    if (kind === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, 0.3, 'sine', 0.09); }, i * 140); }); }
    if (kind === 'hurt') { beep(110, 0.25, 'sawtooth', 0.09); }
  }

  // ---------------- ambience (soft underwater pad + bubble blips, replaces bare beeps) ----------------
  var ambStarted = false, ambGain = null, ambTimer = null;
  function startAmbience() {
    if (ambStarted) return; ambStarted = true;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      ambGain = AC.createGain(); ambGain.gain.value = 0;
      var filt = AC.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 320;
      var o1 = AC.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
      var o2 = AC.createOscillator(); o2.type = 'sine'; o2.frequency.value = 82.5;
      var g1 = AC.createGain(); g1.gain.value = 0.5;
      var g2 = AC.createGain(); g2.gain.value = 0.28;
      var lfo = AC.createOscillator(); lfo.frequency.value = 0.07;
      var lg = AC.createGain(); lg.gain.value = 0.012;
      lfo.connect(lg); lg.connect(ambGain.gain);
      o1.connect(g1); g1.connect(filt); o2.connect(g2); g2.connect(filt);
      filt.connect(ambGain); ambGain.connect(AC.destination);
      ambGain.gain.linearRampToValueAtTime(G.muted ? 0 : 0.035, AC.currentTime + 3);
      o1.start(); o2.start(); lfo.start();
      ambTimer = setInterval(function () {
        if (G.muted || !AC) return;
        try { beep(280 + Math.random() * 420, 0.18, 'sine', 0.015); } catch (e) { /* silent */ }
      }, 3400);
    } catch (e) { /* audio unavailable — game continues silently */ }
  }
  function setAmbienceMuted(m) {
    if (ambGain && AC) { try { ambGain.gain.setValueAtTime(m ? 0 : 0.035, AC.currentTime); } catch (e) { /* silent */ } }
  }

  // ---------------- helpers ----------------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function fmt(n) { return Math.max(0, Math.round(n)); }

  var scene, diver, diverTex = '', diverShadow, shark, sharkTex = '', items = [], rings = [], arrows = [], bubblesFx = [], props = [];
  var hud = {}, buildPanel = null, promptTxt = null, toastTxt = null, transTxt = null, grain = null;
  var keys, cursors, safeZone, escapeLine, radar, flashCone, flashlight, grip, vign, titleUI = null, titleOverlay = null, endUI = null, endOverlay = null;
  var vel = { x: 0, y: 0 };
  var diverHome = { x: 640, y: 360 };
  var trapLabel = null;
  var plankton = []; // fixed gold motes inside the night flashlight cone

  function toast(msg) { G.msg = msg; G.msgT = 3; if (toastTxt) toastTxt.setText(msg); }

  // ---------------- Phaser ----------------
  var config = {
    type: Phaser.AUTO, parent: 'wrap', width: W, height: H,
    backgroundColor: '#04121f',
    physics: { default: 'arcade' },
    scene: { preload: preload, create: create, update: update }
  };
  new Phaser.Game(config);

  function preload() {
    this.load.image('bg-day', 'assets/bg-day.jpg');
    this.load.image('bg-build', 'assets/bg-build.jpg');
    this.load.image('bg-current', 'assets/bg-current.jpg');
    this.load.image('bg-night', 'assets/bg-night.jpg');
    this.load.image('diver-swim', 'assets/diver-swim.png');
    this.load.image('diver-reach', 'assets/diver-reach.png');
    this.load.image('diver-stand', 'assets/diver-stand.png');
    this.load.image('diver-night', 'assets/diver-night.png'); // v9: night-only diver (hands + torch painted in, like the kit)
    this.load.image('shark-open', 'assets/shark-open.png');
    this.load.image('shark-half', 'assets/shark-half.png');
    this.load.image('crab', 'assets/crab.png');
    this.load.image('shelter', 'assets/shelter.png');
    this.load.image('trap', 'assets/trap.png');
    this.load.image('item-seaweed', 'assets/item-seaweed.png');
    this.load.image('item-fish', 'assets/item-fish.png');
    this.load.image('item-rock', 'assets/item-rock.png');
    this.load.image('item-metal', 'assets/item-metal.png');
    this.load.image('item-rope', 'assets/item-rope.png');
    this.load.image('item-knife', 'assets/item-knife.png');
    this.load.image('item-medkit', 'assets/item-medkit.png');
    this.load.image('item-trap', 'assets/item-trap.png');
    this.load.image('item-flashlight', 'assets/item-flashlight.png');
    this.load.image('item-barrel', 'assets/item-barrel.png');
    this.load.image('item-bread', 'assets/item-bread.png');
    this.load.image('item-hammer', 'assets/item-hammer.png');
    this.load.image('ring', 'assets/ring.png');
    this.load.image('bubble', 'assets/bubble.png');
    this.load.image('jelly', 'assets/jelly.png');
    this.load.image('grain', 'assets/grain.png');
    this.load.image('shadow', 'assets/shadow.png');
  }

  function panel(g, x, y, w, h, fill, alpha, stroke) {
    g.fillStyle(fill, alpha === undefined ? 0.82 : alpha);
    g.fillRoundedRect(x, y, w, h, 12);
    g.lineStyle(2, stroke || 0x0a2a3a, 1);
    g.strokeRoundedRect(x, y, w, h, 12);
  }

  function bar(g, x, y, w, h, frac, color) {
    g.fillStyle(0x0a1a26, 1); g.fillRoundedRect(x, y, w, h, 6);
    g.fillStyle(color, 1);
    if (frac > 0.02) g.fillRoundedRect(x, y, w * clamp(frac, 0, 1), h, 6);
  }

  function makeText(x, y, str, size, color, align, st) {
    return scene.add.text(x, y, str, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: size + 'px',
      fontStyle: 'bold', color: color || '#ffffff', align: align || 'left',
      stroke: '#06222e', strokeThickness: (st === undefined ? 4 : st)
    }).setScrollFactor(0).setDepth(50);
  }

  // fit an icon image inside a box, preserving aspect
  function fitIcon(img, boxW, boxH) {
    var s = Math.min(boxW / img.width, boxH / img.height);
    img.setDisplaySize(img.width * s, img.height * s);
  }

  function create() {
    scene = this;
    keys = this.input.keyboard.addKeys('W,A,S,D,E,B,M,R,SHIFT,TAB');
    cursors = this.input.keyboard.createCursorKeys();
    this.input.keyboard.on('keydown-E', onInteract);
    this.input.keyboard.on('keydown-B', function () { if (G.mode === 'build') { G.buildOpen = !G.buildOpen; refreshBuildPanel(); } });
    // v12: 1/2/3 select a build-menu item
    this.input.keyboard.on('keydown-ONE', function () { if (G.mode === 'build') { G.buildSel = 0; refreshBuildPanel(); } });
    this.input.keyboard.on('keydown-TWO', function () { if (G.mode === 'build') { G.buildSel = 1; refreshBuildPanel(); } });
    this.input.keyboard.on('keydown-THREE', function () { if (G.mode === 'build') { G.buildSel = 2; refreshBuildPanel(); } });
    this.input.keyboard.on('keydown-M', function () { G.muted = !G.muted; setAmbienceMuted(G.muted); toast(G.muted ? 'Sound OFF [M]' : 'Sound ON [M]'); });
    this.input.keyboard.on('keydown-R', function () { if (G.mode === 'victory' || G.mode === 'gameover') startGame('build'); });
    this.input.keyboard.on('keydown-N', function () { if (DEBUG) nextMode(); });
    this.input.keyboard.on('keydown-ENTER', function () { if (G.mode === 'title') startGame('build'); });
    this.input.on('pointerdown', function (p) {
      if (G.mode === 'title') { startGame('build'); return; }
      if (G.mode === 'victory' || G.mode === 'gameover') { startGame('build'); return; }
      if (G.mode === 'build') {
        // v12: click a menu row to select it, click BUILD to build it
        for (var ri3 = 0; ri3 < 3; ri3++) {
          if (p.x >= 34 && p.x <= 314 && p.y >= BUILD_ROWS[ri3] && p.y <= BUILD_ROWS[ri3] + 86) {
            G.buildSel = ri3; refreshBuildPanel(); return;
          }
        }
        if (p.x >= 44 && p.x <= 304 && p.y >= 506 && p.y <= 548) {
          if (diver && dist(diver.x, diver.y, 640, 470) < 260) buildSelected();
          else toast('Swim to the shelter dome to build!');
          return;
        }
      }
      var best = null, bd = 120;
      items.forEach(function (it) {
        if (!it.active) return;
        var d = dist(p.x, p.y, it.sprite.x, it.sprite.y);
        if (d < bd) { bd = d; best = it; }
      });
      if (best) collect(best);
    });

    // film grain over the whole frame (above panels, below text)
    grain = scene.add.tileSprite(640, 360, W, H, 'grain').setDepth(48).setAlpha(0.05).setScrollFactor(0);
    // red danger vignette (night shark proximity)
    vign = scene.add.rectangle(640, 360, W, H, 0xff2211, 0).setDepth(45).setScrollFactor(0);
    buildHUD();
    showTitle();

    window.__tidebreak = {
      state: G, goto: function (m) { startGame(m); },
      next: nextMode, complete: completeObjective,
      tp: function (x, y) { if (diver) { diver.x = x; diver.y = y; vel.x = 0; vel.y = 0; } },
      pos: function () { return diver ? { x: Math.round(diver.x), y: Math.round(diver.y) } : null; },
      items: function () { return items.map(function (i) { return { k: i.kind, x: i.x, y: i.y, a: i.active }; }); },
      interact: function () { onInteract(); },
      collectAll: function () { items.slice().forEach(function (it) { if (it.active) collect(it); }); },
      set: function (k, v) { G[k] = v; }
    };
    var startScene = params.get('scene');
    if (startScene && MODES[startScene]) { startGame(startScene); }
    else if (params.get('auto') === '1') { startGame('build'); }
  }

  // ================= HUD (per-scene, kit layout) =================
  // hud[mode] = { els: [objects to toggle], g: graphics, t: {dynamic texts}, hot: {txts, gets} }
  function reg(mode, obj) { hud[mode].els.push(obj); return obj; }

  function makeHotbar(mode, x, y, slots, numbered) {
    // slots: [{icon, num, get}] — big kit-sized slots (80x58, icon ~72x46, count 21px)
    var Hh = { txts: [], gets: [], icons: [] };
    for (var i = 0; i < slots.length; i++) {
      var sx = x + 12 + i * 92;
      var ic = null;
      if (slots[i].icon) {
        ic = scene.add.image(sx + 40, y + 29, slots[i].icon).setDepth(41).setScrollFactor(0);
        fitIcon(ic, 72, 46);
        reg(mode, ic);
        Hh.icons.push(ic);
      }
      var ct = makeText(sx + 76, y + 32, '', 21, '#ffffff', 'right').setOrigin(1, 0);
      reg(mode, ct);
      Hh.txts.push(ct);
      Hh.gets.push(slots[i].get);
      if (numbered) {
        var nt = makeText(sx + 5, y + 3, slots[i].num, 14, '#ffe27a');
        reg(mode, nt);
      }
    }
    hud[mode].hot = Hh;
    hud[mode].hotbarBox = { x: x, y: y, n: slots.length };
  }

  function buildHUD() {
    ['build', 'gather', 'current', 'night'].forEach(function (m) {
      hud[m] = { els: [], g: scene.add.graphics().setDepth(40).setScrollFactor(0), t: {}, hot: null, hotbarBox: null };
      hud[m].els.push(hud[m].g);
    });

    // ---------- GATHER (SS1) ----------
    var g = hud.gather, T = g.t;
    T.o2 = reg('gather', makeText(30, 22, 'OXYGEN', 20, '#bfefff'));
    T.o2pct = reg('gather', makeText(196, 48, '72%', 30, '#ffffff'));
    T.depth = reg('gather', makeText(30, 82, 'DEPTH -18m', 18, '#cfeeff'));
    T.temp = reg('gather', makeText(520, 48, '28\u00B0C', 30, '#ffffff'));
    reg('gather', makeText(520, 22, 'BODYTEMP', 18, '#bfefff'));
    T.kn = reg('gather', makeText(688, 48, '1.2 kn', 30, '#ffffff'));
    reg('gather', makeText(688, 22, 'CURRENT \u2192', 18, '#bfefff'));
    T.day = reg('gather', makeText(868, 20, 'DAY 3 \u2022 13:24', 22, '#ffffff'));
    T.food = reg('gather', makeText(868, 70, 'FOOD 12/30', 22, '#ffe9b0'));
    reg('gather', makeText(1094, 16, 'MAP', 16, '#ffffff'));
    T.mapDot = reg('gather', scene.add.graphics().setDepth(41).setScrollFactor(0));
    T.hp = reg('gather', makeText(1100, 176, 'HEALTH 92%', 20, '#9dffb0'));
    T.quest = reg('gather', makeText(1030, 220, '\u2605 QUEST: SEAWEED 0/12', 15, '#ffe27a'));
    T.next = reg('gather', makeText(1030, 244, 'NEXT: RIDE THE CURRENT \u2192', 14, '#cfeeff'));
    reg('gather', makeText(1030, 292, 'GATHER \u2192 RIDE \u2192 SURVIVE', 15, '#ffe27a'));
    reg('gather', makeText(640, 696, '[TAB] INVENTORY   [E] COLLECT   [Q] CRAFT', 13, '#bfe3ef', 'center').setOrigin(0.5, 0));
    makeHotbar('gather', 60, 620, [
      { icon: 'item-seaweed', get: function () { return G.seaweed; } },
      { icon: 'item-fish', get: function () { return G.fish; } },
      { icon: 'item-knife', get: function () { return 1; } },
      { icon: 'item-medkit', get: function () { return 1; } },
      { icon: 'item-rock', get: function () { return G.rock; } },
      { icon: 'item-trap', get: function () { return 1; } },
      { icon: 'item-flashlight', get: function () { return 1; } },
      { icon: null, get: function () { return 0; } }
    ], false);

    // ---------- NIGHT (SS2) ----------
    var n = hud.night, N = n.t;
    N.o2 = reg('night', makeText(40, 30, 'OXYGEN', 22, '#bfefff'));
    N.o2pct = reg('night', makeText(220, 78, '34%', 52, '#ff5040'));
    N.o2warn = reg('night', makeText(40, 140, 'LOW \u2014 REFILL SOON!', 26, '#ff5040'));
    N.day = reg('night', makeText(640, 22, 'DAY 3 \u2022 21:47', 22, '#ffffff', 'center').setOrigin(0.5, 0));
    N.depth = reg('night', makeText(640, 92, '-32 m', 44, '#9fe8ff', 'center').setOrigin(0.5, 0));
    reg('night', makeText(640, 66, 'DEPTH', 18, '#bfefff', 'center').setOrigin(0.5, 0));
    N.hp = reg('night', makeText(1250, 24, '78%', 22, '#9dffb0').setOrigin(1, 0));
    reg('night', makeText(996, 26, 'HEALTH', 18, '#9dffb0'));
    N.sharkChip = reg('night', makeText(706, 238, 'SHARK\nNEARBY\n12M', 20, '#ffffff', 'center').setOrigin(0.5, 0));
    N.dist = reg('night', makeText(500, 480, 'DIST: 12m', 20, '#ffffff', 'center').setOrigin(0.5, 0));
    reg('night', makeText(16, 696, 'SURVIVAL MODE  |  NIGHT DIVE  |  v0.9.2', 14, '#bfe3ef'));
    // radar dots are scene objects (created in setupNight); label here
    reg('night', makeText(1150, 690, 'YOU \u2022 SHARK', 13, '#ffffff', 'center').setOrigin(0.5, 0));

    // ---------- BUILD (SS3) ----------
    var b = hud.build, B = b.t;
    reg('build', makeText(640, 22, 'SURVIVE THE DEEP \u2014 BUILD MODE', 22, '#ffe27a', 'center').setOrigin(0.5, 0));
    B.o2 = reg('build', makeText(40, 30, 'OXYGEN', 20, '#bfefff'));
    B.o2pct = reg('build', makeText(196, 48, '75%', 30, '#ffffff'));
    B.depth = reg('build', makeText(40, 82, 'DEPTH -18m', 18, '#cfeeff'));
    B.hp = reg('build', makeText(470, 76, 'HEALTH 90%', 20, '#9dffb0'));
    B.food = reg('build', makeText(470, 106, 'FOOD 12/30', 20, '#ffe9b0'));
    reg('build', makeText(1030, 24, '12:34 \u2014 DAY 3', 20, '#ffffff'));
    // v13: night countdown chip (build 12:34, night 21:47 -> 9h 13m to night)
    B.nightChip1 = reg('build', makeText(1098, 67, 'SHARK PATROLS AT NIGHT', 12, '#ff9a8a', 'center').setOrigin(0.5, 0));
    B.nightChip2 = reg('build', makeText(1098, 85, 'NIGHT IN 9H 13M', 19, '#ffe27a', 'center').setOrigin(0.5, 0));
    // build menu (left panel) — v12: 3 craftable items, select with 1-3 / click
    reg('build', makeText(174, 194, 'BUILD MENU', 26, '#ffe27a', 'center').setOrigin(0.5, 0));
    B.rowTitle = []; B.rowCost = []; B.rowFx = []; B.rowHave = [];
    for (var ri = 0; ri < 3; ri++) {
      B.rowTitle.push(reg('build', makeText(44, BUILD_ROWS[ri] + 5, '', 19, '#ffffff')));
      B.rowCost.push(reg('build', makeText(44, BUILD_ROWS[ri] + 27, '', 15, '#cfeeff')));
      B.rowFx.push(reg('build', makeText(44, BUILD_ROWS[ri] + 46, '', 13, '#ffe9b0')));
      B.rowHave.push(reg('build', makeText(44, BUILD_ROWS[ri] + 64, '', 13, '#9dffb0')));
    }
    B.buildBtn = reg('build', makeText(174, 517, 'BUILD [E]', 22, '#ffffff', 'center').setOrigin(0.5, 0));
    B.shelter = reg('build', makeText(44, 556, 'SHELTER 2/3 \u2014 WALLS DONE, ROOF NEXT', 14, '#ffe27a'));
    B.rockLab = reg('build', makeText(400, 548, 'ROCK \u00D76', 16, '#ffe27a', 'center').setOrigin(0.5, 0));
    B.metalLab = reg('build', makeText(486, 592, 'METAL \u00D74', 16, '#ffe27a', 'center').setOrigin(0.5, 0));
    B.ropeLab = reg('build', makeText(566, 606, 'ROPE \u00D72', 16, '#ffe27a', 'center').setOrigin(0.5, 0));
    B.trapLab = reg('build', makeText(1010, 560, 'TRAP: 3 FISH \u2713', 17, '#ffffff', 'center').setOrigin(0.5, 0));
    reg('build', makeText(640, 696, '1-3 SELECT ITEM  |  E TO BUILD  |  B BUILD MENU', 13, '#bfe3ef', 'center').setOrigin(0.5, 0));
    makeHotbar('build', 60, 620, [
      { icon: 'item-rock', num: '1', get: function () { return G.rock; } },
      { icon: 'item-metal', num: '2', get: function () { return G.metal; } },
      { icon: 'item-rope', num: '3', get: function () { return G.rope; } },
      { icon: 'item-trap', num: '4', get: function () { return 1; } },
      { icon: 'item-fish', num: '5', get: function () { return G.fish; } },
      { icon: 'item-hammer', num: '6', get: function () { return 1; } },
      { icon: 'item-seaweed', num: '7', get: function () { return G.seaweed; } },
      { icon: null, num: '8', get: function () { return 0; } }
    ], true);

    // ---------- CURRENT (SS4) ----------
    var c = hud.current, C = c.t;
    C.o2 = reg('current', makeText(30, 22, 'OXYGEN', 20, '#bfefff'));
    C.o2pct = reg('current', makeText(220, 22, '64%', 26, '#ffffff'));
    C.hp = reg('current', makeText(30, 56, 'HEALTH 85%', 20, '#9dffb0'));
    C.depth = reg('current', makeText(30, 84, 'DEPTH -42m', 16, '#cfeeff'));
    C.day = reg('current', makeText(640, 22, 'DAY 3 \u2022 15:40', 22, '#ffffff', 'center').setOrigin(0.5, 0));
    C.kn = reg('current', makeText(540, 68, 'CURRENT: 3.4 knots', 19, '#ffffff'));
    C.strong = reg('current', makeText(540, 94, 'STRONG', 24, '#ffb020'));
    C.speed = reg('current', makeText(890, 82, 'SPEED: 5.2 m/s', 18, '#ffffff').setOrigin(1, 0));
    C.food = reg('current', makeText(1250, 26, 'FOOD COLLECTED: 12/30', 20, '#ffffff').setOrigin(1, 0));
    C.items = reg('current', makeText(1250, 66, '3 ITEMS IN CURRENT \u2192', 16, '#ffe27a').setOrigin(1, 0));
    C.holdon = reg('current', makeText(670, 152, 'STRONG CURRENT - HOLD ON!', 20, '#ffb020', 'center').setOrigin(0.5, 0));
    C.ride = reg('current', makeText(430, 232, 'RIDE THE CURRENT \u2192', 20, '#ffffff', 'center').setOrigin(0.5, 0));
    C.hunger = reg('current', makeText(940, 628, 'HUNGER 60%', 16, '#ffe9b0'));
    C.temp = reg('current', makeText(940, 652, 'TEMP: 9\u00B0C', 16, '#cfeeff'));
    reg('current', makeText(40, 528, 'You', 16, '#ffffff'));
    reg('current', makeText(40, 692, 'EXIT \u2192 120m', 16, '#ffe27a'));
    C.mapDot = reg('current', scene.add.graphics().setDepth(41).setScrollFactor(0));
    makeHotbar('current', 240, 620, [
      { icon: 'item-knife', num: '1', get: function () { return 1; } },
      { icon: 'item-barrel', num: '2', get: function () { return 1; } },
      { icon: 'item-medkit', num: '3', get: function () { return 1; } },
      { icon: 'item-trap', num: '4', get: function () { return 1; } },
      { icon: 'item-trap', num: '5', get: function () { return 1; } },
      { icon: 'item-flashlight', num: '6', get: function () { return 1; } },
      { icon: null, num: '', get: function () { return 0; } }
    ], true);

    // shared prompt + toast + transition text
    promptTxt = makeText(640, 600, '', 22, '#ffe27a', 'center').setOrigin(0.5, 0);
    toastTxt = makeText(24, 606, '', 20, '#ffffff');
    transTxt = makeText(640, 300, '', 40, '#ffffff', 'center').setOrigin(0.5, 0).setVisible(false);
    showHUD(null);
  }

  function showHUD(mode) {
    ['build', 'gather', 'current', 'night'].forEach(function (m) {
      var on = (m === mode);
      hud[m].els.forEach(function (o) { o.setVisible(on); });
    });
    var playing = !!mode;
    promptTxt.setVisible(playing);
    toastTxt.setVisible(playing);
    // v11: in night the toast used to sit at (24, 588), ON TOP of the
    // SAFE ZONE circle (centre 150,600 r82). It now sits centred at the
    // bottom (640, 662) — clear of the zone, the radar and the footer.
    if (mode === 'night') { toastTxt.setPosition(640, 662).setOrigin(0.5, 0); }
    else { toastTxt.setOrigin(0, 0); toastTxt.setPosition(mode === 'current' ? 300 : 24, 588); }
  }

  function drawHotbar(mode) {
    var Hh = hud[mode].hot, box = hud[mode].hotbarBox;
    if (!Hh || !box) return;
    var g = hud[mode].g;
    panel(g, box.x - 12, box.y - 10, box.n * 92 + 24, 78, 0x06283a, 0.85, 0x2a6a86);
    for (var i = 0; i < box.n; i++) {
      var x = box.x + i * 92;
      g.fillStyle(0x0a3547, 1); g.fillRoundedRect(x, box.y, 80, 58, 6);
      g.lineStyle(1, 0x3a8aa8, 1); g.strokeRoundedRect(x, box.y, 80, 58, 6);
      var v = Hh.gets[i]();
      Hh.txts[i].setText(v > 0 ? '\u00D7' + v : '');
    }
  }

  function drawHUD() {
    if (G.mode === 'title' || G.mode === 'victory' || G.mode === 'gameover') return;
    var M = MODES[G.mode];
    var g = hud[G.mode].g, T = hud[G.mode].t;
    g.clear();

    if (G.mode === 'gather') {
      panel(g, 16, 14, 480, 96, 0x06283a, 0.85, 0x2a6a86);
      bar(g, 30, 52, 160, 22, G.o2 / 100, G.o2 > 40 ? 0x2ee6c8 : (G.o2 > 20 ? 0xffb020 : 0xff3020));
      panel(g, 510, 14, 150, 96, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 674, 14, 180, 96, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 868, 14, 210, 44, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 868, 64, 210, 46, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 1094, 14, 170, 150, 0x06283a, 0.85, 0x2a6a86);
      g.fillStyle(0x2a9db5, 1); g.fillRect(1102, 34, 154, 112);
      // sand patch (bottom-left)
      g.fillStyle(0xc9b078, 1); g.fillEllipse(1135, 132, 46, 14);
      // coral clusters: pink (top-right), orange (right), green reef (bottom-left), purple (mid)
      g.fillStyle(0xff6fa5, 1);
      g.fillCircle(1232, 52, 9); g.fillCircle(1242, 62, 7); g.fillCircle(1224, 64, 6); g.fillCircle(1236, 74, 5);
      g.fillStyle(0xff8c42, 1);
      g.fillCircle(1238, 108, 8); g.fillCircle(1246, 120, 6); g.fillCircle(1228, 120, 5);
      g.fillStyle(0x7be36a, 1);
      g.fillCircle(1118, 118, 8); g.fillCircle(1128, 128, 6); g.fillCircle(1112, 130, 5); g.fillCircle(1122, 106, 4);
      g.fillStyle(0xc96fd0, 1);
      g.fillCircle(1170, 60, 6); g.fillCircle(1178, 70, 5); g.fillCircle(1162, 70, 4);
      // rocks + seaweed tufts (green dots)
      g.fillStyle(0x8a9a8a, 1); g.fillCircle(1150, 92, 7); g.fillCircle(1200, 140, 6);
      g.fillStyle(0x3aff8a, 1); g.fillCircle(1145, 80, 3); g.fillCircle(1195, 80, 3); g.fillCircle(1210, 135, 3);
      var md = T.mapDot; md.clear();
      var mx = 1102 + (diver.x / 1280) * 154, my = 34 + (diver.y / 720) * 112;
      md.fillStyle(0xffffff, 1); md.fillTriangle(mx, my - 7, mx - 6, my + 6, mx + 6, my + 6);
      panel(g, 1094, 170, 170, 36, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 1020, 214, 244, 64, 0x0a2a10, 0.85, 0xffd76a);
      panel(g, 1020, 286, 244, 30, 0x06283a, 0.85, 0x2a6a86);
      T.o2pct.setText(fmt(G.o2) + '%');
      T.o2pct.setColor(G.o2 > 20 ? '#ffffff' : '#ff5040');
      T.depth.setText('DEPTH ' + Math.round(G.depth) + 'm');
      T.temp.setText(M.temp + '\u00B0C');
      T.kn.setText(M.kn.toFixed(1) + ' kn');
      T.day.setText('DAY 3 \u2022 ' + G.time);
      T.food.setText('FOOD ' + G.food + '/30');
      T.hp.setText('HEALTH ' + fmt(G.health) + '%');
      T.quest.setText('\u2605 QUEST: SEAWEED ' + G.seaweed + '/12');
      T.next.setText('NEXT: RIDE THE CURRENT \u2192');
      drawHotbar('gather');
    }

    if (G.mode === 'night') {
      panel(g, 16, 14, 380, 170, 0x0a0f1e, 0.9, 0x3a5a7a);
      bar(g, 40, 62, 250, 18, G.o2 / 100, 0xff3020);
      panel(g, 560, 14, 160, 40, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 560, 60, 300, 110, 0x0a0f1e, 0.9, 0x3a5a7a);
      panel(g, 980, 14, 284, 56, 0x0a0f1e, 0.9, 0x3a5a7a);
      bar(g, 1080, 30, 110, 14, G.health / 100, 0x37e05a);
      // red shark chip floats ABOVE the shark's head — never covers its back/dorsal fin
      var chipCx = shark ? clamp(shark.x - 100, 110, 1170) : 700;
      var chipY = shark ? clamp(shark.y - 215, 140, 320) : 210;
      panel(g, chipCx - 85, chipY, 170, 92, 0xc81e1e, 0.95, 0xff5040);
      g.fillStyle(0xff3020, 1); g.fillTriangle(chipCx - 105, chipY + 40, chipCx - 85, chipY + 10, chipCx - 65, chipY + 40);
      g.fillStyle(0xffffff, 1); g.fillRect(chipCx - 87, chipY + 22, 4, 12); g.fillRect(chipCx - 87, chipY + 37, 4, 4);
      T.sharkChip.setPosition(chipCx, chipY + 10);
      panel(g, 420, 466, 160, 40, 0x06283a, 0.9, 0x37e8c8);
      T.o2pct.setText(fmt(G.o2) + '%');
      T.o2warn.setVisible(G.o2 < 40);
      T.day.setText('DAY 3 \u2022 ' + G.time);
      T.depth.setText(Math.round(G.depth) + ' m');
      T.hp.setText(fmt(G.health) + '%');
      T.sharkChip.setText('SHARK\nNEARBY\n' + fmt(G.sharkDist) + 'M');
      T.dist.setText('DIST: ' + fmt(G.sharkDist) + 'm');
    }

    if (G.mode === 'build') {
      panel(g, 440, 14, 400, 40, 0x06283a, 0.9, 0xffd76a);
      panel(g, 16, 14, 300, 140, 0x06283a, 0.85, 0x2a6a86);
      bar(g, 40, 62, 200, 20, G.o2 / 100, G.o2 > 40 ? 0x2ee6c8 : 0xffb020);
      panel(g, 440, 64, 300, 84, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 1010, 14, 254, 40, 0x06283a, 0.85, 0x2a6a86);
      // v13: night countdown chip — under the clock, right of the
      // health/food panel, clear of the compass (x 1202+) and the shark
      panel(g, 1000, 60, 196, 58, 0x06283a, 0.9, 0xffd76a);
      // compass circle
      g.fillStyle(0x0a3547, 1); g.fillCircle(1232, 96, 30);
      g.lineStyle(2, 0x6ec6e0, 1); g.strokeCircle(1232, 96, 30);
      g.fillStyle(0xffd76a, 1); g.fillTriangle(1232, 74, 1224, 100, 1240, 100);
      g.fillStyle(0xff5040, 1); g.fillTriangle(1232, 118, 1224, 100, 1240, 100);
      // build menu — v12: 3 selectable rows (panel 24,180,300,420)
      panel(g, 24, 180, 300, 420, 0x0a3a4a, 0.92, 0x6ec6e0);
      for (var ri2 = 0; ri2 < 3; ri2++) {
        var it2 = BUILD_ITEMS[ri2];
        var built2 = isBuilt(it2.key);
        var afford2 = canAfford(it2);
        var sel2 = (G.buildSel === ri2);
        g.fillStyle(built2 ? 0x14401e : (sel2 ? 0x14455e : 0x0a3547), 1);
        g.fillRoundedRect(34, BUILD_ROWS[ri2], 280, 86, 8);
        g.lineStyle(sel2 ? 3 : 2, built2 ? 0x37e05a : (sel2 ? 0xffd76a : 0x3a8aa8), 1);
        g.strokeRoundedRect(34, BUILD_ROWS[ri2], 280, 86, 8);
        T.rowTitle[ri2].setText((ri2 + 1) + ' \u00B7 ' + it2.name + (built2 ? ' \u2713' : ''));
        T.rowTitle[ri2].setColor(built2 ? '#9dffb0' : (sel2 ? '#ffe27a' : '#ffffff'));
        T.rowCost[ri2].setText('Cost:  ' + costStr(it2));
        T.rowFx[ri2].setText(it2.fx);
        T.rowHave[ri2].setText(haveStr(it2));
        T.rowHave[ri2].setColor(built2 ? '#9dffb0' : (afford2 ? '#9dffb0' : '#ffb0a0'));
      }
      var selIt = BUILD_ITEMS[G.buildSel];
      var selBuilt = isBuilt(selIt.key);
      var selReady = canAfford(selIt) && !selBuilt;
      g.fillStyle(selReady ? 0x2fae4a : 0x1a5a2a, 1); g.fillRoundedRect(44, 506, 260, 42, 8);
      g.lineStyle(2, selReady ? 0x9dffb0 : 0x3a8aa8, 1); g.strokeRoundedRect(44, 506, 260, 42, 8);
      // shelter progress: 3 segments
      for (var i = 0; i < 3; i++) {
        g.fillStyle(i < G.shelter ? 0xffd76a : 0x0a1a26, 1);
        g.fillRoundedRect(44 + i * 88, 576, 80, 12, 4);
      }
      T.o2pct.setText(fmt(G.o2) + '%');
      T.depth.setText('DEPTH ' + Math.round(G.depth) + 'm');
      T.hp.setText('HEALTH ' + fmt(G.health) + '%');
      T.food.setText('FOOD ' + G.food + '/30');
      T.buildBtn.setText(selBuilt ? '\u2713 BUILT' : (selReady ? 'BUILD [E] \u2014 READY!' : 'BUILD [E]'));
      T.shelter.setText('SHELTER ' + G.shelter + '/3 \u2014 ' + (G.shelter >= 3 ? 'COMPLETE!' : 'WALLS DONE, ROOF NEXT'));
      T.rockLab.setText('ROCK \u00D7' + G.rock + (G.rock >= 6 ? ' \u2713' : ''));
      T.metalLab.setText('METAL \u00D7' + G.metal + (G.metal >= 4 ? ' \u2713' : ''));
      T.ropeLab.setText('ROPE \u00D7' + G.rope + (G.rope >= 2 ? ' \u2713' : ''));
      T.trapLab.setText('TRAP: ' + G.trapFish + ' FISH \u2713');
      drawHotbar('build');
    }

    if (G.mode === 'current') {
      panel(g, 16, 14, 300, 110, 0x06283a, 0.85, 0x2a6a86);
      bar(g, 96, 26, 150, 14, G.o2 / 100, G.o2 > 40 ? 0x2ee6c8 : 0xffb020);
      bar(g, 96, 60, 150, 14, G.health / 100, 0x37e05a);
      panel(g, 520, 14, 240, 40, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 520, 60, 380, 76, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 1000, 14, 264, 44, 0x06283a, 0.85, 0xffd76a);
      panel(g, 1000, 64, 264, 34, 0x06283a, 0.85, 0x2a6a86);
      panel(g, 520, 146, 400, 36, 0x0a2a10, 0.85, 0xffb020);
      panel(g, 330, 218, 240, 40, 0x06283a, 0.9, 0x37e8ff);
      // mini-map bottom-left: winding canyon channel with rock walls + moss
      panel(g, 24, 520, 200, 168, 0x06283a, 0.85, 0x2a6a86);
      g.fillStyle(0x0e3a4a, 1); g.fillRect(32, 528, 184, 152);
      // canyon rock walls on both sides of the channel
      g.fillStyle(0x6a7a72, 1);
      g.fillCircle(48, 545, 12); g.fillCircle(44, 580, 14); g.fillCircle(52, 620, 11); g.fillCircle(46, 660, 12);
      g.fillCircle(196, 548, 13); g.fillCircle(200, 590, 11); g.fillCircle(192, 632, 14); g.fillCircle(198, 668, 10);
      g.fillStyle(0x8a9a8a, 1);
      g.fillCircle(60, 560, 6); g.fillCircle(188, 610, 6); g.fillCircle(56, 645, 5);
      // moss patches on the rocks
      g.fillStyle(0x5a9a4a, 1);
      g.fillCircle(50, 552, 5); g.fillCircle(196, 556, 6); g.fillCircle(48, 628, 5); g.fillCircle(194, 640, 5);
      // channel: winding blue flow with a lighter core
      g.lineStyle(12, 0x2a9db5, 1);
      g.lineBetween(62, 545, 100, 585); g.lineBetween(100, 585, 82, 625); g.lineBetween(82, 625, 122, 665);
      g.lineStyle(5, 0x7be8ff, 1);
      g.lineBetween(62, 545, 100, 585); g.lineBetween(100, 585, 82, 625); g.lineBetween(82, 625, 122, 665);
      // flow arrows inside the channel
      g.fillStyle(0xbfefff, 1);
      g.fillTriangle(88, 568, 80, 578, 96, 578); g.fillTriangle(96, 610, 88, 620, 104, 620);
      // EXIT marker at the channel end (gold)
      g.fillStyle(0xffd76a, 1); g.fillTriangle(128, 656, 118, 672, 138, 672);
      var md2 = T.mapDot; md2.clear();
      var mx2 = 60 + (diver.x / 1280) * 60, my2 = 545 + (diver.y / 720) * 120;
      md2.fillStyle(0xffffff, 1); md2.fillTriangle(mx2, my2 - 7, mx2 - 6, my2 + 6, mx2 + 6, my2 + 6);
      panel(g, 920, 620, 280, 68, 0x06283a, 0.85, 0x2a6a86);
      bar(g, 1040, 632, 120, 12, G.hunger / 100, 0xffb020);
      T.o2pct.setText(fmt(G.o2) + '%');
      T.hp.setText('HEALTH ' + fmt(G.health) + '%');
      T.depth.setText('DEPTH ' + Math.round(G.depth) + 'm');
      T.day.setText('DAY 3 \u2022 ' + G.time);
      T.kn.setText('CURRENT: ' + M.kn.toFixed(1) + ' knots');
      T.speed.setText('SPEED: ' + G.speed.toFixed(1) + ' m/s');
      T.food.setText('FOOD COLLECTED: ' + G.food + '/30');
      T.items.setText(G.currentGot + '/3 ITEMS IN CURRENT \u2192');
      T.hunger.setText('HUNGER ' + fmt(G.hunger) + '%');
      T.temp.setText('TEMP: ' + M.temp + '\u00B0C');
      drawHotbar('current');
    }
  }

  // ---------------- title / end screens ----------------
  function showTitle() {
    G.mode = 'title';
    showHUD(null);
    scene.add.image(640, 360, 'bg-day').setDepth(0).setDisplaySize(W, H);
    titleOverlay = scene.add.graphics().setDepth(10);
    titleOverlay.fillStyle(0x03101d, 0.55); titleOverlay.fillRect(0, 0, W, H);
    titleUI = scene.add.container(0, 0).setDepth(20);
    var t1 = scene.add.text(640, 150, 'TIDEBREAK', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '84px', fontStyle: 'bold', color: '#bfefff', stroke: '#03263a', strokeThickness: 8 }).setOrigin(0.5);
    var t2 = scene.add.text(640, 230, 'THE LAST LIGHT  \u2022  UNDERWATER SURVIVAL  \u2022  DAY 3', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffe27a', stroke: '#03263a', strokeThickness: 5 }).setOrigin(0.5);
    var t3 = scene.add.text(640, 300, 'Build the Air Shelter \u2192 Gather seaweed 12/12 \u2192 Ride the 3.4 kn current \u2192 Survive the night shark.\nWatch your oxygen. The deep does not forgive.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '20px', color: '#eafcff', align: 'center', stroke: '#03263a', strokeThickness: 4 }).setOrigin(0.5);
    var t4 = scene.add.text(640, 420, 'WASD / ARROWS swim   \u2022   SHIFT fast swim (burns O2)   \u2022   E collect / build\nB build menu   \u2022   Click an item to collect it   \u2022   M mute', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '18px', color: '#cfeeff', align: 'center' }).setOrigin(0.5);
    var t5 = scene.add.text(640, 520, 'CLICK OR PRESS ENTER TO DIVE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '30px', fontStyle: 'bold', color: '#ffffff', stroke: '#03263a', strokeThickness: 6 }).setOrigin(0.5);
    scene.tweens.add({ targets: t5, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });
    titleUI.add([t1, t2, t3, t4, t5]);
    var dv = scene.add.image(640, 640, 'diver-swim').setDepth(15).setDisplaySize(300, 107);
    scene.tweens.add({ targets: dv, y: 628, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    titleUI.add(dv);
  }

  function showEnd(win) {
    G.mode = win ? 'victory' : 'gameover';
    showHUD(null);
    if (buildPanel) { buildPanel.destroy(); buildPanel = null; }
    if (flashCone) { flashCone.destroy(); flashCone = null; }
    if (flashlight) { flashlight.destroy(); flashlight = null; }
    if (grip) { grip.destroy(); grip = null; }
    if (radar) { radar.destroy(); radar = null; }
    var endOverlayG = scene.add.graphics().setDepth(30);
    endOverlayG.fillStyle(win ? 0x03281a : 0x28060a, 0.72); endOverlayG.fillRect(0, 0, W, H);
    endOverlay = endOverlayG;
    endUI = scene.add.container(0, 0).setDepth(40);
    var head = win ? 'SURVIVED DAY 3' : 'THE DEEP CLAIMED YOU';
    var sub = win
      ? 'The shark turned away. The shelter held. You lived to dive again.'
      : 'Oxygen ran out / health reached zero. Press R to try Day 3 again.';
    var t1 = scene.add.text(640, 170, head, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '64px', fontStyle: 'bold', color: win ? '#9dffb0' : '#ff8070', stroke: '#03263a', strokeThickness: 8 }).setOrigin(0.5);
    var t2 = scene.add.text(640, 250, sub, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '20px', color: '#eafcff', align: 'center' }).setOrigin(0.5);
    var stats = 'SEAWEED ' + G.seaweed + '/12    FISH ' + G.fish + '    CRAB ' + G.crab +
      '    SHELTER ' + G.shelter + '/3    FOOD ' + G.food + '/30\n' +
      'TIME DIVED ' + fmt(G.playSecs) + 's    OXYGEN LEFT ' + fmt(G.o2) + '%    HEALTH ' + fmt(G.health) + '%';
    var t3 = scene.add.text(640, 340, stats, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ffe27a', align: 'center', stroke: '#03263a', strokeThickness: 4 }).setOrigin(0.5);
    var t4 = scene.add.text(640, 470, 'PRESS R OR CLICK TO DIVE AGAIN', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    scene.tweens.add({ targets: t4, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });
    endUI.add([t1, t2, t3, t4]);
    if (win) sfx('win');
  }

  // ---------------- scene setup ----------------
  function clearSceneObjects() {
    items.forEach(function (it) { it.sprite.destroy(); if (it.ring) it.ring.destroy(); if (it.label) it.label.destroy(); });
    items = []; arrows.forEach(function (a) { a.destroy(); }); arrows = [];
    if (diver) diver.destroy();
    if (diverShadow) { diverShadow.destroy(); diverShadow = null; }
    if (shark) { shark.destroy(); shark = null; }
    if (safeZone) { safeZone.destroy(); safeZone = null; }
    if (escapeLine) { escapeLine.destroy(); escapeLine = null; }
    if (flashCone) { flashCone.destroy(); flashCone = null; }
    if (flashlight) { flashlight.destroy(); flashlight = null; }
    if (grip) { grip.destroy(); grip = null; }
    if (radar) { radar.destroy(); radar = null; }
    if (buildPanel) { buildPanel.destroy(); buildPanel = null; }
    if (titleUI) { titleUI.destroy(); titleUI = null; }
    if (titleOverlay) { titleOverlay.destroy(); titleOverlay = null; }
    if (endUI) { endUI.destroy(); endUI = null; }
    if (endOverlay) { endOverlay.destroy(); endOverlay = null; }
    bubblesFx.forEach(function (b) { b.destroy(); }); bubblesFx = [];
    props.forEach(function (pr) { pr.destroy(); }); props = [];
    trapLabel = null;
    plankton = [];
    diverTex = ''; sharkTex = '';
  }

  function addItem(key, x, y, dw, dh, kind, label, ringScale) {
    var sp = scene.add.image(x, y, key).setDepth(5).setDisplaySize(dw, dh).setInteractive({ useHandCursor: true });
    sp.on('pointerdown', function () { collect({ sprite: sp, kind: kind, active: true, x: x, y: y }); });
    var ring = null, lab = null;
    if (kind === 'seaweed' || kind === 'currentItem' || kind === 'crab') {
      var rs = ringScale || 0.55;
      ring = scene.add.image(x, y, 'ring').setDepth(4).setScale(rs).setAlpha(0.9);
      scene.tweens.add({ targets: ring, scale: rs + 0.07, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });
    }
    if (label) {
      // clean gold [E] badge sitting on top of the glow ring, clear of the item
      lab = makeText(x, y - dh / 2 - 30, label, 16, '#241a00', 'center', 0).setOrigin(0.5, 0).setDepth(6);
      lab.setBackgroundColor('#ffd76a');
      lab.setPadding(6, 2, 6, 2);
    }
    var it = { sprite: sp, ring: ring, label: lab, kind: kind, active: true, x: x, y: y };
    items.push(it);
    return it;
  }

  function setDiverPose(tex, dw, dh, flip) {
    if (diverTex === tex && diver.flipX === flip) return;
    diverTex = tex;
    diver.setTexture(tex);
    diver.setDisplaySize(dw, dh);
    diver.setFlipX(flip);
  }

  function startGame(mode) {
    clearSceneObjects();
    var M = MODES[mode];
    G.mode = mode; G.time = M.time; G.depth = M.depth; G.depthBase = M.depth;
    G.o2 = M.o2; G.health = M.health; G.transitioning = false;
    if (mode === 'gather') G.seaweed = 0; // quest counts 0 -> 12 with exactly 12 tufts
    G.buildOpen = (mode === 'build');
    if (mode === 'build') { G.buildSel = 0; G.o2Tank = false; G.repel = false; }
    G.currentGot = 0; G.riding = false; G.safe = false; G.biteCd = 0;
    vel.x = 0; vel.y = 0;
    scene.add.image(640, 360, M.bg).setDepth(0).setDisplaySize(W, H);
    // diver (one canonical sprite set, all scenes; faces LEFT natively)
    var start = { build: [600, 440], gather: [640, 330], current: [600, 380], night: [210, 390] }[mode];
    diverHome = { x: start[0], y: start[1] };
    G.depthHome = start[1]; // depth reads the kit value at the scene start position
    // v9: night uses its own sprite — diver + both hands + torch painted as one,
    // like the kit (the old sprite's hands are open and never touch the torch).
    // 290x118 keeps the head the same screen size as the 280x100 swim sprite.
    var nightDiver = mode === 'night';
    // v12: current-scene diver is 1.3x so he reads against the blue arrows
    var curBig = (mode === 'current');
    diver = scene.add.image(start[0], start[1], nightDiver ? 'diver-night' : 'diver-swim').setDepth(10)
      .setDisplaySize(nightDiver ? 290 : (curBig ? 364 : 280), nightDiver ? 118 : (curBig ? 130 : 100));
    diver.setTint(M.tint);
    diver.setFlipX(M.flip);
    diverTex = nightDiver ? 'diver-night' : 'diver-swim';
    // soft contact shadow under the diver
    diverShadow = scene.add.image(start[0], start[1] + (curBig ? 62 : 52), 'shadow').setDepth(4).setDisplaySize(curBig ? 286 : 220, curBig ? 55 : 42).setAlpha(0.3);
    // ambient bubbles
    for (var i = 0; i < 10; i++) {
      var b = scene.add.image(Phaser.Math.Between(60, 1220), Phaser.Math.Between(200, 650), 'bubble')
        .setDepth(3).setScale(Phaser.Math.FloatBetween(0.3, 0.8)).setAlpha(0.35);
      bubblesFx.push(b);
      scene.tweens.add({ targets: b, y: b.y - 180, alpha: 0.08, duration: Phaser.Math.Between(4000, 8000), repeat: -1, delay: i * 400,
        onRepeat: function (tw, t) { t.y = Phaser.Math.Between(450, 650); t.alpha = 0.35; } });
    }
    if (mode === 'build') setupBuild();
    if (mode === 'gather') setupGather();
    if (mode === 'current') setupCurrent();
    if (mode === 'night') setupNight();
    showHUD(mode);
    transTxt.setText(M.title).setVisible(true);
    setTimeout(function () { transTxt.setVisible(false); }, 1800);
    // current's quest text is already the blue RIDE THE CURRENT box — toast a
    // different line so it does not appear twice on screen
    toast(mode === 'current' ? 'Grab 3 items in the flow!' : M.quest);
    startAmbience();
    drawHUD();
  }

  function setupBuild() {
    // shelter dome (centre) + fish trap (right) — painterly sprites on the plate
    var sh = scene.add.image(640, 470, 'shelter').setDepth(4).setDisplaySize(430, 323);
    props.push(sh);
    var tr = scene.add.image(1010, 430, 'trap').setDepth(4).setDisplaySize(240, 217);
    props.push(tr);
    // v13: distant shark silhouette patrolling the open water behind the
    // dome — far, dim, purely decorative (no AI, no damage, no collision).
    // Depth 2 (below dome depth 4 / diver depth 10), alpha 0.42, slow
    // drift in the empty upper-right water; never covers HUD, panel,
    // diver, dome, trap or toast. Faces its direction of travel.
    var bgShark = scene.add.image(1080, 185, 'shark-half').setDepth(2).setDisplaySize(210, 108).setAlpha(0.42);
    props.push(bgShark);
    scene.tweens.add({ targets: bgShark, x: 985, y: 200, duration: 16000, yoyo: true, repeat: -1, ease: 'Sine.inOut',
      onYoyo: function (tw, t) { t.setFlipX(true); },
      onRepeat: function (tw, t) { t.setFlipX(false); } });
    // labelled material piles on the sand (decorative; counts are live in the HUD)
    var rp = scene.add.image(400, 600, 'item-rock').setDepth(4).setDisplaySize(84, 78);
    var mp = scene.add.image(486, 640, 'item-metal').setDepth(4).setDisplaySize(96, 58);
    var rop = scene.add.image(566, 655, 'item-rope').setDepth(4).setDisplaySize(92, 62);
    props.push(rp, mp, rop);
    // materials scattered on the sand (real pickups)
    var spots = [
      ['item-rock', 200, 600, 70, 65, 'rock'], ['item-rock', 300, 630, 70, 65, 'rock'],
      ['item-rock', 880, 620, 70, 65, 'rock'], ['item-rock', 180, 540, 70, 65, 'rock'],
      ['item-rock', 1080, 590, 70, 65, 'rock'], ['item-rock', 430, 610, 70, 65, 'rock'],
      ['item-metal', 350, 560, 80, 48, 'metal'], ['item-metal', 760, 640, 80, 48, 'metal'],
      ['item-metal', 980, 560, 80, 48, 'metal'], ['item-metal', 520, 640, 80, 48, 'metal'],
      ['item-rope', 420, 580, 80, 54, 'rope'], ['item-rope', 850, 580, 80, 54, 'rope'],
      // v12: extra metal/rope on the right sand so the 2 new menu items can
      // be built in the same run as the shelter (8 metal / 3 rope total)
      ['item-metal', 1170, 560, 80, 48, 'metal'], ['item-metal', 1210, 650, 80, 48, 'metal'],
      ['item-metal', 1000, 670, 80, 48, 'metal'], ['item-metal', 860, 690, 80, 48, 'metal'],
      ['item-rope', 1120, 670, 80, 54, 'rope']
    ];
    spots.forEach(function (s) { addItem(s[0], s[1], s[2], s[3], s[4], s[5], null); });
    refreshBuildPanel();
  }

  function refreshBuildPanel() {
    // build menu lives in the HUD now; just redraw it
    if (G.mode === 'build') drawHUD();
  }

  function setupGather() {
    var spots = [[420, 480], [520, 560], [760, 470], [880, 560], [1010, 480], [300, 420],
                 [620, 590], [1120, 560], [180, 520], [700, 420], [940, 640], [560, 470]];
    spots.forEach(function (s) { addItem('item-seaweed', s[0], s[1], 64, 87, 'seaweed', null); });
    addItem('crab', 240, 560, 120, 115, 'crab', '[E]', 0.95);
    props.push(scene.add.image(1080, 300, 'item-fish').setDepth(3).setDisplaySize(84, 48));
    props.push(scene.add.image(980, 260, 'item-fish').setDepth(3).setDisplaySize(70, 40));
    props.push(scene.add.image(1180, 340, 'item-fish').setDepth(3).setDisplaySize(62, 35));
  }

  function setupCurrent() {
    var spots = [
      ['item-fish', 1020, 300, 84, 48, 'currentItem'],
      ['item-bread', 1010, 470, 84, 51, 'currentItem'],
      ['item-barrel', 1080, 600, 66, 78, 'currentItem']
    ];
    spots.forEach(function (s) { addItem(s[0], s[1], s[2], s[3], s[4], s[5], '[E] GRAB'); });
    // v12: fewer, smaller, fainter code-drawn flow arrows (9 -> 6, 54px ->
    // 46px, alpha 0.6 -> 0.38) so the bigger diver reads in the channel
    for (var i = 0; i < 6; i++) {
      var a = scene.add.text(Phaser.Math.Between(240, 1180), Phaser.Math.Between(180, 620), '\u2192',
        { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '46px', fontStyle: 'bold', color: '#37e8ff' })
        .setDepth(3).setAlpha(0.38);
      arrows.push(a);
      scene.tweens.add({ targets: a, x: a.x + 160, alpha: 0.2, duration: Phaser.Math.Between(1800, 3000), repeat: -1,
        onRepeat: function (tw, t) { t.x = Phaser.Math.Between(240, 500); } });
    }
    toast('STRONG CURRENT \u2014 HOLD ON! Ride it \u2192');
  }

  function setupNight() {
    // MOON v4: a real moon, not a bare bulb — pale blue-grey disc, soft
    // craters, feathered edge + natural halo, still bright. Drawn over the
    // plate's grey disc.
    var mg = scene.add.graphics().setDepth(2);
    // natural halo: wide, feathered, no hard ring
    mg.fillStyle(0xdfeaf5, 0.03); mg.fillCircle(442, 62, 170);
    mg.fillStyle(0xdfeaf5, 0.05); mg.fillCircle(442, 62, 130);
    mg.fillStyle(0xe6eef6, 0.08); mg.fillCircle(442, 62, 100);
    mg.fillStyle(0xeef3f8, 0.14); mg.fillCircle(442, 62, 72);
    // bright, wide moonlight column down to the seabed (kit: broad + bright)
    mg.fillStyle(0xffffff, 0.07); mg.fillRect(372, 100, 140, 560);
    mg.fillStyle(0xffffff, 0.10); mg.fillRect(402, 100, 80, 560);
    mg.fillStyle(0xffffff, 0.12); mg.fillRect(420, 100, 44, 560);
    // soft outer edge, then the pale blue-grey disc
    mg.fillStyle(0xe6edf4, 0.35); mg.fillCircle(442, 62, 46);
    mg.fillStyle(0xe9eff5, 1.0); mg.fillCircle(442, 62, 42);
    mg.fillStyle(0xf4f8fb, 0.95); mg.fillCircle(442, 62, 34);
    // faint craters (soft blue-grey maria) — just enough to read as a moon
    mg.fillStyle(0xb7c2cf, 0.45); mg.fillCircle(428, 54, 7);
    mg.fillStyle(0xaeb9c6, 0.40); mg.fillCircle(452, 48, 5);
    mg.fillStyle(0xb7c2cf, 0.38); mg.fillCircle(458, 72, 8);
    mg.fillStyle(0xc3ccd6, 0.40); mg.fillCircle(436, 76, 5);
    mg.fillStyle(0xaeb9c6, 0.32); mg.fillCircle(444, 64, 4);
    mg.fillStyle(0xc3ccd6, 0.35); mg.fillCircle(422, 68, 4);
    // soft upper-left highlight so the disc is bright but not flat white
    mg.fillStyle(0xffffff, 0.28); mg.fillCircle(434, 52, 16);
    props.push(mg);
    // v11: cone depth 9.5 — ABOVE the shark (depth 9), BELOW the diver (10).
    // v6 kept the cone under the shark so it could never wash over the body,
    // but the kit's brightest area is the shark's HEAD lit by the beam, and
    // the beam ends at the nose, so only the head is ever under it. The
    // glowing orange eye still reads through the low-alpha gold.
    flashCone = scene.add.graphics().setDepth(9.5);
    // v9: NO code-drawn torch or grip in the night scene any more — both are
    // painted into the diver-night sprite (hands + torch as one, like the kit).
    // The graphics objects stay (cleared every frame) so the teardown code
    // that destroys them keeps working untouched.
    flashlight = scene.add.graphics().setDepth(11);
    grip = scene.add.graphics().setDepth(12);
    // shark (blue-grey, glowing orange eye — KEPT as-is per Rendi) — starts
    // far right so the beam spans the gap to the diver, like the kit
    shark = scene.add.image(1010, 370, 'shark-open').setDepth(9).setDisplaySize(460, 230);
    shark.setFlipX(false); // sprite faces left natively
    sharkTex = 'shark-open';
    // safe zone (bottom-left) + dashed escape route — bright, pulsing, hard to miss
    safeZone = scene.add.container(0, 0).setDepth(7);
    var zg = scene.add.graphics();
    zg.lineStyle(2, 0x37e05a, 0.5); zg.strokeCircle(150, 600, 82);
    zg.fillStyle(0x37e05a, 0.18); zg.fillCircle(150, 600, 82);
    zg.lineStyle(4, 0x37e05a, 1); zg.strokeCircle(150, 600, 70);
    zg.fillStyle(0x37e05a, 0.35); zg.fillCircle(150, 600, 70);
    zg.fillStyle(0x9dffb0, 1); zg.fillCircle(150, 600, 8);
    var zt = scene.add.text(150, 540, '\u25B2 SAFE ZONE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#9dffb0', backgroundColor: '#062a12', padding: { x: 8, y: 4 } }).setOrigin(0.5, 0);
    safeZone.add([zg, zt]);
    scene.tweens.add({ targets: safeZone, alpha: 0.85, duration: 700, yoyo: true, repeat: -1 });
    escapeLine = scene.add.graphics().setDepth(6);
    // radar (bottom-right) WITH a real map inside: landmass coastline + islet + safe marker
    radar = scene.add.container(0, 0).setDepth(30);
    var rg = scene.add.graphics();
    rg.fillStyle(0x04141f, 0.9); rg.fillCircle(1150, 610, 62);
    // landmass (right side) with an irregular coastline
    var coast = [[1168, 552], [1196, 560], [1208, 584], [1198, 606], [1210, 628], [1196, 652], [1176, 668], [1162, 646], [1170, 622], [1158, 600], [1166, 576]];
    rg.fillStyle(0x0e3a4a, 1);
    rg.beginPath(); rg.moveTo(coast[0][0], coast[0][1]);
    coast.forEach(function (p) { rg.lineTo(p[0], p[1]); });
    rg.closePath(); rg.fillPath();
    rg.lineStyle(1.5, 0x37e8c8, 0.9);
    rg.beginPath(); rg.moveTo(coast[0][0], coast[0][1]);
    coast.forEach(function (p) { rg.lineTo(p[0], p[1]); });
    rg.closePath(); rg.strokePath();
    // small islet (left) + safe-zone marker on the map
    rg.fillStyle(0x0e3a4a, 1); rg.fillCircle(1108, 640, 9);
    rg.lineStyle(1, 0x37e8c8, 0.8); rg.strokeCircle(1108, 640, 9);
    rg.fillStyle(0x37e05a, 1); rg.fillCircle(1104, 656, 4);
    rg.lineStyle(3, 0x37e8c8, 1); rg.strokeCircle(1150, 610, 62);
    rg.lineStyle(1, 0x37e8c8, 0.6); rg.strokeCircle(1150, 610, 32);
    rg.lineBetween(1150 - 62, 610, 1150 + 62, 610); rg.lineBetween(1150, 610 - 62, 1150, 610 + 62);
    radar.add([rg]);
    radar.youDot = scene.add.circle(1150, 610, 5, 0x37e05a).setDepth(31);
    radar.sharkDot = scene.add.circle(1180, 610, 6, 0xff3020).setDepth(31);
    radar.add([radar.youDot, radar.sharkDot]);
    // glowing jellyfish ambience
    [[220, 300], [700, 210], [1050, 260], [1200, 430]].forEach(function (p) {
      var j = scene.add.image(p[0], p[1], 'jelly').setDepth(3).setScale(0.8).setAlpha(0.9);
      props.push(j);
      scene.tweens.add({ targets: j, y: p[1] - 18, duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    // dense plankton motes for the flashlight cone: each mote stores its
    // fraction along the beam (t) + lateral fraction (s), so motes stay
    // inside the beam as it shortens to the shark's nose; spread grows
    // with distance, like the kit's wide volumetric cone
    // v7: DENSE plankton — the kit's cone is packed with thousands of tiny
    // gold motes; v6's 150 read sparse and pale. 1000 motes, mostly r1-2.
    plankton = [];
    for (var pi = 0; pi < 1000; pi++) {
      plankton.push({ t: 0.08 + Math.random() * 0.9, s: (Math.random() * 2 - 1) * 0.92,
        r: (pi % 12 === 0) ? Phaser.Math.Between(3, 4) : Phaser.Math.Between(1, 2) });
    }
    sfx('alarm');
    toast('SHARK NEARBY 12M \u2014 GET TO THE SAFE ZONE!');
  }

  // ---------------- interaction ----------------
  function nearestItem() {
    var best = null, bd = 95;
    items.forEach(function (it) {
      if (!it.active) return;
      var d = dist(diver.x, diver.y, it.x, it.y);
      if (d < bd) { bd = d; best = it; }
    });
    return best;
  }

  function onInteract() {
    if (G.mode === 'title' || G.mode === 'victory' || G.mode === 'gameover') return;
    if (G.mode === 'build') {
      var nearShelter = dist(diver.x, diver.y, 640, 470) < 260;
      if (nearShelter) {
        // shelter already complete + selected: refill, as before
        if (G.shelter >= 3 && G.buildSel === 0) { G.o2 = Math.min(100, G.o2 + 15); toast('Air pocket: +15% OXYGEN'); return; }
        if (buildSelected()) return;
        // not built (missing mats / already built — buildSelected toasted
        // why): fall through to collect, as the old code did
      }
    }
    var it = nearestItem();
    if (it) collect(it);
  }

  function collect(it) {
    if (!it || it.active === false) return;
    var entry = null;
    items.forEach(function (e) { if (e.sprite === it.sprite) entry = e; });
    if (entry) { entry.active = false; entry.sprite.destroy(); if (entry.ring) entry.ring.destroy(); if (entry.label) entry.label.destroy(); }
    else if (it.sprite && it.sprite.active) { it.sprite.destroy(); }
    sfx('pick');
    if (it.kind === 'seaweed') { G.seaweed++; G.food = Math.min(30, G.food + 1); toast('+1 Seaweed collected!  (' + G.seaweed + '/12)'); }
    else if (it.kind === 'crab') { G.crab++; G.food = Math.min(30, G.food + 3); toast('+1 Crab! +3 FOOD'); }
    else if (it.kind === 'rock') { G.rock++; toast('+1 Rock  (' + G.rock + '/6)'); refreshBuildPanel(); }
    else if (it.kind === 'metal') { G.metal++; toast('+1 Metal  (' + G.metal + '/4)'); refreshBuildPanel(); }
    else if (it.kind === 'rope') { G.rope++; toast('+1 Rope  (' + G.rope + '/2)'); refreshBuildPanel(); }
    else if (it.kind === 'currentItem') { G.currentGot++; G.food = Math.min(30, G.food + 2); toast('Grabbed in the current! (' + G.currentGot + '/3)'); }
    else { G.fish++; toast('+1 Fish!'); }
    checkObjective();
  }

  function completeObjective() {
    if (G.mode === 'build') { G.rock = 6; G.metal = 4; G.rope = 2; G.shelter = 3; }
    if (G.mode === 'gather') { G.seaweed = 12; }
    if (G.mode === 'current') { G.currentGot = 3; }
    if (G.mode === 'night') { G.safe = true; }
    checkObjective(true);
  }

  function checkObjective(force) {
    if (G.transitioning) return;
    if (G.mode === 'build' && G.shelter >= 3) {
      G.transitioning = true;
      scene.time.delayedCall(1200, function () { nextMode(); }); return;
    }
    if (G.mode === 'gather' && G.seaweed >= 12) {
      toast('QUEST COMPLETE: SEAWEED 12/12!'); sfx('win');
      G.transitioning = true;
      scene.time.delayedCall(force ? 100 : 1200, function () { nextMode(); }); return;
    }
    if (G.mode === 'current' && G.currentGot >= 3) {
      toast('CURRENT RIDDEN! 3/3 items'); sfx('win');
      G.transitioning = true;
      scene.time.delayedCall(force ? 100 : 1200, function () { nextMode(); }); return;
    }
    if (G.mode === 'night' && G.safe) { showEnd(true); return; }
  }

  function nextMode() {
    if (G.mode === 'build') startGame('gather');
    else if (G.mode === 'gather') startGame('current');
    else if (G.mode === 'current') startGame('night');
    else if (G.mode === 'night') showEnd(true);
  }

  // ---------------- update ----------------
  function update(time, delta) {
    if (!scene || !diver) return;
    var dt = Math.min(delta, 100) / 1000;
    if (G.mode === 'title' || G.mode === 'victory' || G.mode === 'gameover') return;
    G.elapsed += dt; G.playSecs += dt;
    // animated film grain
    if (grain) { grain.tilePositionX += 0.6; grain.tilePositionY += 0.35; }
    var left = keys.A.isDown || cursors.left.isDown;
    var right = keys.D.isDown || cursors.right.isDown;
    var up = keys.W.isDown || cursors.up.isDown;
    var down = keys.S.isDown || cursors.down.isDown;
    var fast = keys.SHIFT.isDown;
    var sp = (fast ? 260 : 150) * dt;
    var ax = (right ? 1 : 0) - (left ? 1 : 0);
    var ay = (down ? 1 : 0) - (up ? 1 : 0);
    if (G.mode === 'current') {
      ax += 0.9; // 3.4 kn flow to the right
      G.riding = right || fast;
    }
    vel.x += ax * sp * 3; vel.y += ay * sp * 3;
    vel.x *= Math.pow(0.12, dt); vel.y *= Math.pow(0.12, dt);
    diver.x = clamp(diver.x + vel.x * dt, 50, 1230);
    diver.y = clamp(diver.y + vel.y * dt, 140, 640);
    G.speed = Math.hypot(vel.x, vel.y) / 50;
    if (G.mode === 'current') G.speed += 2.2;
    // diver pose: stand inside the shelter (build), reach when near a pickup, else swim.
    // Sprite faces LEFT natively; flip when moving right — except in the current,
    // where the kit diver rides superman facing LEFT while the flow carries him right.
    // Idle keeps the scene's entry facing (SS1/SS2 face right, SS4 faces left).
    var flip;
    if (G.mode === 'current') flip = false;
    else if (vel.x > 20) flip = true;
    else if (vel.x < -20) flip = false;
    else flip = diver.flipX;
    var near = nearestItem();
    if (G.mode === 'build' && dist(diver.x, diver.y, 640, 470) < 260) {
      setDiverPose('diver-stand', 110, 270, true);
      diver.setAngle(0);
    } else if (G.mode === 'night') {
      // v9: night diver is its own sprite (hands + torch painted in, like the
      // kit) — it must never fall back to swim/reach poses in this scene.
      setDiverPose('diver-night', 290, 118, flip);
      // kit SS2 diver swims near-horizontal ("sedikit diagonal"); the sprite
      // already carries ~2 deg nose-up, so -12 deg here lands ~-14 deg total.
      // v8 used -30 deg, but with a torch FIXED to the sprite that would kink
      // the torch ~30 deg against the level beam to the shark in the opening frame.
      diver.setAngle((flip ? -12 : 12) + clamp(vel.y * 0.06, -8, 8));
    } else if (near) {
      var rs = (G.mode === 'current') ? 1.3 : 1; // v12: bigger diver in the current
      setDiverPose('diver-reach', 190 * rs, 200 * rs, flip);
      diver.setAngle(clamp(vel.y * 0.06, -14, 14));
    } else {
      var ss = (G.mode === 'current') ? 1.3 : 1; // v12: bigger diver in the current
      setDiverPose('diver-swim', 280 * ss, 100 * ss, flip);
      // kit pose (SS1): diagonal — one fin kicked up, body ~30° nose-up
      var base = (G.mode === 'gather') ? (flip ? -30 : 30) : 0;
      diver.setAngle(base + clamp(vel.y * 0.06, -8, 8));
    }
    // contact shadow follows the diver
    if (diverShadow) { diverShadow.x = diver.x; diverShadow.y = diver.y + (G.mode === 'current' ? 62 : 52); diverShadow.setAlpha(diverTex === 'diver-stand' ? 0.4 : 0.3); }
    // oxygen / hunger / depth
    var drain = 0.22 + (fast ? 0.45 : 0) + (G.mode === 'night' ? 0.1 : 0);
    if (G.o2Tank) drain *= 0.7; // v12: Oxygen Tank — drain 30% slower
    if (G.mode === 'build' && dist(diver.x, diver.y, 640, 470) < 200 && G.shelter >= 3) drain = -0.9;
    G.o2 = clamp(G.o2 - drain * dt, 0, 100);
    G.hunger = clamp(G.hunger - 0.12 * dt, 0, 100);
    G.depth = (G.depthBase || -18) - (diver.y - (G.depthHome || 140)) / 500 * 12;
    if (G.o2 <= 0) { G.health = clamp(G.health - 2.5 * dt, 0, 100); if (G.health <= 0) { showEnd(false); return; } }
    if (G.hunger <= 0) G.health = clamp(G.health - 0.8 * dt, 0, 100);
    if (G.health <= 0) { showEnd(false); return; }
    // trap fishes over time
    if (G.mode === 'build') {
      G.trapTimer += dt;
      if (G.trapTimer > 8) { G.trapTimer = 0; G.trapFish++; G.fish++; toast('Fish trap: +1 FISH'); }
    }
    // shark AI (night) — slower hunt (100 vs 165) so the kit's wide gap
    // between diver and shark survives the opening seconds
    if (G.mode === 'night' && shark) {
      var dx = diver.x - shark.x, dy = diver.y - shark.y;
      var d = Math.hypot(dx, dy) || 1;
      // px-to-metre scale matched to the kit frame: the kit's diver-to-shark
      // gap (~800 px) reads DIST 12m, so the HUD still says ~13m at entry
      G.sharkDist = d / 62;
      var spd = 100 + (G.o2 < 20 ? 20 : 0);
      if (G.repel) spd *= 0.6; // v12: Shark Repellent — hunts 40% slower
      shark.x += dx / d * spd * dt; shark.y += dy / d * spd * dt * 0.7;
      shark.setFlipX(shark.x > diver.x ? false : true);
      shark.setAngle(clamp(dy * 0.05, -10, 10));
      // mouth opens wide when close
      var wantTex = d < 260 ? 'shark-open' : 'shark-half';
      if (sharkTex !== wantTex) { sharkTex = wantTex; shark.setTexture(wantTex); shark.setDisplaySize(460, 230); }
      // --- flashlight + cone, v9: the beam comes from the lens painted in the
      // diver-night sprite and ENDS at the shark's nose (never from the shark's
      // eye, never over its body). The torch is FIXED to the sprite now, so the
      // beam origin is the sprite's lens (measured), not the old code torch.
      var ang = diver.angle * Math.PI / 180;
      var fx = diver.flipX ? 1 : -1;
      // body forward unit (sprite faces left natively; flipX mirrors it)
      var fux = fx * Math.cos(ang), fuy = fx * Math.sin(ang);
      // hand: outstretched arms end ~112 px ahead of the diver's centre
      var hx = diver.x + fux * 112, hy = diver.y + fuy * 112 - 6;
      // shark's nose (sprite faces left; flipX mirrors it)
      var noseX = shark.x + (shark.flipX ? 230 : -230), noseY = shark.y;
      // aim the torch at the shark when it is ahead, else along the body
      var aimX = noseX - hx, aimY = noseY - hy;
      var aimLen = Math.hypot(aimX, aimY) || 1;
      var ahead = aimX * fux + aimY * fuy > 0;
      var aux = ahead ? aimX / aimLen : fux, auy = ahead ? aimY / aimLen : fuy;
      var apx = -auy, apy = aux; // perpendicular, for beam width + torch body
      var beamLen = ahead ? clamp(aimLen + 10, 120, 560) : 480;
      // v9 lens origin, measured on diver-night.png (1885x765, shown 290x118):
      // lens centre native (26, 496), sprite centre (942.5, 382.5) -> forward
      // d = 141 px, across q = +17.5 px (below the centreline, in front of the
      // chest, like the kit). Rotated by the live angle, mirrored by flipX.
      // v10 FIX: the forward offset is fx * +141, NOT fx * -141. The native
      // sprite faces LEFT, so the lens sits 141 px FORWARD of centre; flipX
      // mirrors it (facing right -> +141, facing left -> -141). v9 used -141,
      // which put the lens 141 px BEHIND the diver (at the tail) — the cone
      // then started at the tail and sloped down-right, ending below-left of
      // the shark's head instead of on it (Rendi caught this 1 Dec).
      var cosA = Math.cos(ang), sinA = Math.sin(ang);
      var tx = diver.x + (fx * 141) * cosA - 17.5 * sinA;
      var ty = diver.y + (fx * 141) * sinA + 17.5 * cosA; // torch lens = beam origin
      if (flashlight) { flashlight.clear(); } // v9: torch is in the sprite — nothing drawn in code
      if (grip) { grip.clear(); } // v9: grip is in the sprite — nothing drawn in code
      if (flashCone) {
        // v11 cone, like the kit: NO triangles at all. The v7 stack of
        // layered triangles still showed a straight far edge + visible
        // layer seams at full zoom. Now the beam is a chain of ~70 soft
        // discs whose radius grows and whose alpha falls to ~0 at the far
        // end, so it dissolves into gold dust — a cloud, not a wedge.
        // Bright near the lens, gone at the nose. 1000 plankton motes
        // (unchanged) give the dense gold texture; beam direction and
        // length are exactly as v10 (lens -> shark's nose).
        flashCone.clear();
        var CN = 70, ci, ct, cx, cy, cr, ca, cu, fall;
        for (ci = 0; ci < CN; ci++) {
          ct = ci / (CN - 1);
          cx = tx + aux * beamLen * ct; cy = ty + auy * beamLen * ct;
          // gentle radius wobble so the beam's silhouette is never a
          // perfectly straight line (the kit's edge is ragged gold dust)
          cr = (10 + 185 * Math.pow(ct, 1.15)) * (1 + 0.06 * Math.sin(ci * 2.7) + 0.04 * Math.sin(ci * 5.3));
          // full strength until 70% of the beam (the kit's cone stays
          // bright gold almost to the shark's head), then a smoothstep
          // falloff to zero at the nose — bright, then gone, no edge.
          fall = 1;
          if (ct > 0.7) { cu = (ct - 0.7) / 0.3; fall = 1 - cu * cu * (3 - 2 * cu); }
          ca = 0.055 * fall;
          flashCone.fillStyle(0xffd76a, ca * 0.55);
          flashCone.fillCircle(cx, cy, cr * 1.3);
          flashCone.fillStyle(0xffe9a0, ca);
          flashCone.fillCircle(cx, cy, cr);
        }
        // v11: soft gold wash over the shark's HEAD (the kit's brightest
        // area) — the beam lights the head now that the cone sits above
        // the shark. Low alpha, so the glowing orange eye still burns
        // through it.
        var headX = shark.x + (shark.flipX ? 140 : -140), headY = shark.y - 10;
        flashCone.fillStyle(0xffd76a, 0.05); flashCone.fillCircle(headX, headY, 115);
        flashCone.fillStyle(0xffe9a0, 0.07); flashCone.fillCircle(headX, headY, 70);
        flashCone.fillStyle(0xfff6c8, 0.9); flashCone.fillCircle(tx, ty, 10);
        // dense plankton motes, placed inside the beam from their t/s fractions
        flashCone.fillStyle(0xffdf6e, 0.95);
        plankton.forEach(function (pt) {
          var pd = pt.t * beamLen, pw = 140 * pt.t * pt.s;
          flashCone.fillCircle(tx + aux * pd + apx * pw, ty + auy * pd + apy * pw, pt.r);
        });
      }
      if (escapeLine) {
        // thick dashed escape route (kit: bold dashes + clear arrowhead)
        escapeLine.clear();
        var steps = 10;
        for (var pass = 0; pass < 2; pass++) {
          escapeLine.lineStyle(pass === 0 ? 18 : 10, pass === 0 ? 0x37e05a : 0x9dffb0, pass === 0 ? 0.45 : 1);
          for (var i = 0; i < steps; i++) {
            var t0 = i / steps, t1 = (i + 0.66) / steps;
            escapeLine.lineBetween(
              diver.x + (150 - diver.x) * t0, diver.y + (600 - diver.y) * t0,
              diver.x + (150 - diver.x) * t1, diver.y + (600 - diver.y) * t1);
          }
        }
        var edx = 150 - diver.x, edy = 600 - diver.y, elen = Math.hypot(edx, edy) || 1;
        var eux = edx / elen, euy = edy / elen;
        // arrowhead sits just OUTSIDE the safe-zone ring, pointing into it
        // (at the centre it would hide behind the zone's own fill)
        var ahx = 150 - eux * 102, ahy = 600 - euy * 102;
        escapeLine.fillStyle(0x37e05a, 1);
        escapeLine.fillTriangle(ahx, ahy, ahx - eux * 32 - euy * 15, ahy - euy * 32 + eux * 15, ahx - eux * 32 + euy * 15, ahy - euy * 32 - eux * 15);
      }
      if (radar) {
        radar.youDot.setPosition(1150 + (diver.x - 640) / 640 * 55, 610 + (diver.y - 360) / 360 * 55);
        radar.sharkDot.setPosition(1150 + (shark.x - 640) / 640 * 55, 610 + (shark.y - 360) / 360 * 55);
      }
      if (d < 130) {
        vign.setAlpha(0.35 + 0.15 * Math.sin(time / 120));
        G.biteCd -= dt;
        if (G.biteCd <= 0) {
          G.biteCd = 1.2; G.health = clamp(G.health - 6, 0, 100);
          sfx('hurt'); toast('SHARK BITE! -6 HEALTH \u2014 SWIM TO THE SAFE ZONE!');
          scene.cameras.main.shake(200, 0.012);
        }
      } else { vign.setAlpha(0); }
      if (dist(diver.x, diver.y, 150, 600) < 120 || (diver.x < 240 && diver.y > 520)) {
        G.safe = true; toast('SAFE ZONE REACHED!'); checkObjective();
      }
    }
    // low-O2 warning
    if (G.o2 < 20 && Math.floor(G.elapsed * 2) % 2 === 0) toast('OXYGEN LOW \u2014 REFILL SOON!');
    // prompt for nearest item (top-centre in build so it clears the material piles;
    // y=584 in other scenes so it clears the taller hotbar, panel top y=610)
    promptTxt.setY(G.mode === 'build' ? 168 : 584);
    if (near) promptTxt.setText('[E] ' + near.kind.toUpperCase());
    else if (G.mode === 'build' && dist(diver.x, diver.y, 640, 470) < 260 && !isBuilt(BUILD_ITEMS[G.buildSel].key) && canAfford(BUILD_ITEMS[G.buildSel]))
      promptTxt.setText('[E] BUILD ' + BUILD_ITEMS[G.buildSel].name + '!');
    else promptTxt.setText('');
    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) toastTxt.setText(''); }
    drawHUD();
  }
})();

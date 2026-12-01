/* TIDEBREAK — The Last Light
 * Underwater survival, DAY 3. Four composed scenes (locked concept frames):
 *  1 BUILD  12:34 — finish the Air Shelter (rock x6 / metal x4 / rope x2)
 *  2 GATHER 13:24 — collect seaweed 12/12 (+ crab)
 *  3 CURRENT 15:40 — ride the 3.4 kn current, grab 3 items in the flow
 *  4 NIGHT  21:47 — shark hunt, escape to the SAFE ZONE
 * Written by hand for make.fun best-survival-game-20261130-2200.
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
    depth: -18, speed: 0, sharkDist: 12, time: '12:34',
    elapsed: 0, playSecs: 0, muted: false, startedAt: 0,
    msg: '', msgT: 0, buildOpen: true, riding: false, safe: false,
    trapTimer: 0, biteCd: 0, shakeT: 0, transitioning: false
  };

  var MODES = {
    build:   { bg: 'bg-build',   time: '12:34', depth: -18, o2: 75, health: 90,
               quest: 'FINISH THE AIR SHELTER', next: 'NEXT: GATHER SEAWEED', title: 'DAY 3 \u2022 12:34 \u2014 BUILD THE SHELTER' },
    gather:  { bg: 'bg-day',     time: '13:24', depth: -18, o2: 72, health: 92,
               quest: 'QUEST: SEAWEED 12/12', next: 'NEXT: RIDE THE CURRENT \u2192', title: 'DAY 3 \u2022 13:24 \u2014 GATHER' },
    current: { bg: 'bg-current', time: '15:40', depth: -42, o2: 64, health: 85,
               quest: 'RIDE THE CURRENT \u2192', next: 'NEXT: SURVIVE THE NIGHT', title: 'DAY 3 \u2022 15:40 \u2014 THE CURRENT' },
    night:   { bg: 'bg-night',   time: '21:47', depth: -32, o2: 34, health: 78,
               quest: 'SURVIVE THE NIGHT', next: 'REACH THE SAFE ZONE', title: 'DAY 3 \u2022 21:47 \u2014 NIGHT SHARK' }
  };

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

  // ---------------- helpers ----------------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function fmt(n) { return Math.max(0, Math.round(n)); }

  var scene, diver, shark, items = [], rings = [], arrows = [], bubblesFx = [], props = [];
  var hud = {}, buildPanel = null, promptTxt = null, toastTxt = null, transTxt = null;
  var keys, cursors, safeZone, escapeLine, radar, flashCone, vign, titleUI = null, endUI = null;
  var vel = { x: 0, y: 0 };
  var diverHome = { x: 640, y: 360 };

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
    this.load.image('bg-day', 'assets/bg-day.png');
    this.load.image('bg-build', 'assets/bg-build.png');
    this.load.image('bg-current', 'assets/bg-current.png');
    this.load.image('bg-night', 'assets/bg-night.png');
    this.load.image('diver', 'assets/diver.png');
    this.load.image('shark', 'assets/shark.png');
    this.load.image('crab', 'assets/crab.png');
    this.load.image('seaweed', 'assets/seaweed.png');
    this.load.image('fish', 'assets/fish.png');
    this.load.image('rock', 'assets/rock.png');
    this.load.image('metal', 'assets/metal.png');
    this.load.image('rope', 'assets/rope.png');
    this.load.image('ring', 'assets/ring.png');
    this.load.image('trap', 'assets/trap.png');
    this.load.image('shelter', 'assets/shelter.png');
    this.load.image('bubble', 'assets/bubble.png');
    this.load.image('jelly', 'assets/jelly.png');
  }

  function panel(g, x, y, w, h, fill, alpha, stroke) {
    g.fillStyle(fill, alpha === undefined ? 0.82 : alpha);
    g.fillRoundedRect(x, y, w, h, 12);
    g.lineStyle(2, stroke || 0x0a2a3a, 1);
    g.strokeRoundedRect(x, y, w, h, 12);
  }

  function makeText(x, y, str, size, color, align) {
    return scene.add.text(x, y, str, {
      fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: size + 'px',
      fontStyle: 'bold', color: color || '#ffffff', align: align || 'left',
      stroke: '#06222e', strokeThickness: 4
    }).setScrollFactor(0).setDepth(50);
  }

  function create() {
    scene = this;
    keys = this.input.keyboard.addKeys('W,A,S,D,E,B,M,R,SHIFT,TAB');
    cursors = this.input.keyboard.createCursorKeys();
    this.input.keyboard.on('keydown-E', onInteract);
    this.input.keyboard.on('keydown-B', function () { if (G.mode === 'build') { G.buildOpen = !G.buildOpen; refreshBuildPanel(); } });
    this.input.keyboard.on('keydown-M', function () { G.muted = !G.muted; toast(G.muted ? 'Sound OFF [M]' : 'Sound ON [M]'); });
    this.input.keyboard.on('keydown-R', function () { if (G.mode === 'victory' || G.mode === 'gameover') startGame('build'); });
    this.input.keyboard.on('keydown-N', function () { if (DEBUG) nextMode(); });
    this.input.keyboard.on('keydown-ENTER', function () { if (G.mode === 'title') startGame('build'); });
    this.input.on('pointerdown', function (p) {
      if (G.mode === 'title') { startGame('build'); return; }
      if (G.mode === 'victory' || G.mode === 'gameover') { startGame('build'); return; }
      // click-to-collect: nearest item within 120px of the click
      var best = null, bd = 120;
      items.forEach(function (it) {
        if (!it.active) return;
        var d = dist(p.x, p.y, it.sprite.x, it.sprite.y);
        if (d < bd) { bd = d; best = it; }
      });
      if (best) collect(best);
    });

    buildHUD();
    showTitle();

    // debug / automation hooks (used by the Playwright playtest)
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

  // ---------------- HUD ----------------
  function buildHUD() {
    var g = scene.add.graphics().setDepth(40);
    hud.g = g;
    // top-left OXYGEN panel
    hud.o2Bar = scene.add.graphics().setDepth(41);
    hud.o2Txt = makeText(30, 22, 'OXYGEN', 20, '#bfefff');
    hud.o2Pct = makeText(196, 48, '75%', 30, '#ffffff');
    hud.depthTxt = makeText(30, 82, 'DEPTH -18m', 18, '#cfeeff');
    // top-centre DAY + time
    hud.dayTxt = makeText(640, 16, 'DAY 3 \u2022 12:34', 26, '#ffffff', 'center').setOrigin(0.5, 0);
    hud.questTxt = makeText(640, 52, '', 17, '#ffe27a', 'center').setOrigin(0.5, 0);
    // top-right HEALTH + FOOD
    hud.hpTxt = makeText(1250, 18, 'HEALTH 90%', 20, '#9dffb0').setOrigin(1, 0);
    hud.hpBar = scene.add.graphics().setDepth(41);
    hud.foodTxt = makeText(1250, 70, 'FOOD 12/30', 18, '#ffe9b0').setOrigin(1, 0);
    // quest chip (right, under health)
    hud.chipTxt = makeText(1250, 124, '', 16, '#ffe27a', 'right').setOrigin(1, 0);
    // bottom hotbar
    hud.hot = scene.add.graphics().setDepth(41);
    hud.hotTxt = [];
    for (var i = 0; i < 8; i++) {
      hud.hotTxt.push(makeText(96 + i * 86, 668, '', 15, '#ffffff', 'center').setOrigin(0.5, 0));
    }
    hud.hintTxt = makeText(640, 700, '[WASD] SWIM   [SHIFT] FAST   [E] COLLECT / BUILD   [B] BUILD MENU   [M] MUTE', 13, '#bfe3ef', 'center').setOrigin(0.5, 0);
    promptTxt = makeText(640, 600, '', 22, '#ffe27a', 'center').setOrigin(0.5, 0);
    toastTxt = makeText(24, 606, '', 20, '#ffffff');
    transTxt = makeText(640, 300, '', 40, '#ffffff', 'center').setOrigin(0.5, 0).setVisible(false);
    // red danger vignette (night)
    vign = scene.add.rectangle(640, 360, W, H, 0xff2211, 0).setDepth(45).setScrollFactor(0);
    hideHUD(true);
  }

  function hideHUD(hide) {
    [hud.o2Txt, hud.o2Pct, hud.depthTxt, hud.dayTxt, hud.questTxt, hud.hpTxt,
     hud.foodTxt, hud.chipTxt, hud.hintTxt].forEach(function (t) { t.setVisible(!hide); });
    hud.g.setVisible(!hide); hud.o2Bar.setVisible(!hide); hud.hpBar.setVisible(!hide);
    hud.hot.setVisible(!hide);
    hud.hotTxt.forEach(function (t) { t.setVisible(!hide); });
  }

  function drawHUD() {
    if (G.mode === 'title' || G.mode === 'victory' || G.mode === 'gameover') return;
    var g = hud.g; g.clear();
    panel(g, 16, 14, 300, 96, 0x06283a, 0.85, 0x2a6a86);          // oxygen
    panel(g, 500, 10, 280, 74, 0x06283a, 0.85, 0x2a6a86);         // day/time
    panel(g, 964, 14, 300, 96, 0x06283a, 0.85, 0x2a6a86);         // health/food
    var chip = MODES[G.mode] ? MODES[G.mode].next : '';
    if (chip) panel(g, 964, 118, 300, 30, 0x0a2a10, 0.8, 0x3fae5a);
    // O2 bar
    var b = hud.o2Bar; b.clear();
    b.fillStyle(0x0a1a26, 1); b.fillRoundedRect(30, 52, 160, 22, 6);
    var oc = G.o2 > 40 ? 0x2ee6c8 : (G.o2 > 20 ? 0xffb020 : 0xff3020);
    b.fillStyle(oc, 1); b.fillRoundedRect(30, 52, 160 * clamp(G.o2, 0, 100) / 100, 22, 6);
    // HP bar (below the HEALTH text, inside the right panel)
    b = hud.hpBar; b.clear();
    b.fillStyle(0x0a1a26, 1); b.fillRoundedRect(1010, 48, 190, 14, 5);
    b.fillStyle(0x37e05a, 1); b.fillRoundedRect(1010, 48, 190 * clamp(G.health, 0, 100) / 100, 14, 5);
    // hotbar
    var h = hud.hot; h.clear();
    panel(h, 60, 640, 700, 56, 0x06283a, 0.85, 0x2a6a86);
    var slots = [
      { n: G.seaweed, l: 'SEAWEED' }, { n: G.fish, l: 'FISH' }, { n: 1, l: 'KNIFE' },
      { n: 1, l: 'MEDKIT' }, { n: G.rock, l: 'ROCK' }, { n: G.metal, l: 'METAL' },
      { n: G.rope, l: 'ROPE' }, { n: G.trapFish, l: 'TRAP' }
    ];
    for (var i = 0; i < 8; i++) {
      var x = 70 + i * 86;
      h.fillStyle(0x0a3547, 1); h.fillRoundedRect(x, 648, 74, 40, 6);
      h.lineStyle(1, 0x3a8aa8, 1); h.strokeRoundedRect(x, 648, 74, 40, 6);
      hud.hotTxt[i].setText(slots[i].l + ' x' + slots[i].n);
    }
    hud.o2Pct.setText(fmt(G.o2) + '%');
    hud.o2Pct.setColor(G.o2 > 20 ? '#ffffff' : '#ff5040');
    hud.depthTxt.setText('DEPTH ' + Math.round(G.depth) + 'm   SPEED ' + G.speed.toFixed(1) + ' m/s');
    hud.dayTxt.setText('DAY 3 \u2022 ' + G.time);
    hud.questTxt.setText(MODES[G.mode] ? MODES[G.mode].quest : '');
    hud.hpTxt.setText('HEALTH ' + fmt(G.health) + '%');
    hud.foodTxt.setText('FOOD ' + G.food + '/30   HUNGER ' + fmt(G.hunger) + '%');
    hud.chipTxt.setText(chip);
    if (G.mode === 'night') {
      hud.chipTxt.setText('SHARK ' + fmt(G.sharkDist) + 'M \u2014 GET TO SAFETY');
    }
    if (G.mode === 'current') {
      hud.chipTxt.setText('CURRENT 3.4 kn \u2022 ITEMS ' + G.currentGot + '/' + G.currentNeed);
    }
  }

  // ---------------- title / end screens ----------------
  function showTitle() {
    G.mode = 'title';
    hideHUD(true);
    scene.add.image(640, 360, 'bg-day').setDepth(0).setDisplaySize(W, H);
    var g = scene.add.graphics().setDepth(10);
    g.fillStyle(0x03101d, 0.55); g.fillRect(0, 0, W, H);
    titleUI = scene.add.container(0, 0).setDepth(20);
    var t1 = scene.add.text(640, 150, 'TIDEBREAK', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '84px', fontStyle: 'bold', color: '#bfefff', stroke: '#03263a', strokeThickness: 8 }).setOrigin(0.5);
    var t2 = scene.add.text(640, 230, 'THE LAST LIGHT  \u2022  UNDERWATER SURVIVAL  \u2022  DAY 3', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffe27a', stroke: '#03263a', strokeThickness: 5 }).setOrigin(0.5);
    var t3 = scene.add.text(640, 300, 'Build the Air Shelter \u2192 Gather seaweed 12/12 \u2192 Ride the 3.4 kn current \u2192 Survive the night shark.\nWatch your oxygen. The deep does not forgive.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '20px', color: '#eafcff', align: 'center', stroke: '#03263a', strokeThickness: 4 }).setOrigin(0.5);
    var t4 = scene.add.text(640, 420, 'WASD / ARROWS swim   \u2022   SHIFT fast swim (burns O2)   \u2022   E collect / build\nB build menu   \u2022   Click an item to collect it   \u2022   M mute', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '18px', color: '#cfeeff', align: 'center' }).setOrigin(0.5);
    var t5 = scene.add.text(640, 520, 'CLICK OR PRESS ENTER TO DIVE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '30px', fontStyle: 'bold', color: '#ffffff', stroke: '#03263a', strokeThickness: 6 }).setOrigin(0.5);
    scene.tweens.add({ targets: t5, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });
    titleUI.add([t1, t2, t3, t4, t5]);
    var dv = scene.add.image(640, 640, 'diver').setDepth(15).setDisplaySize(300, 158);
    scene.tweens.add({ targets: dv, y: 628, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    titleUI.add(dv);
  }

  function showEnd(win) {
    G.mode = win ? 'victory' : 'gameover';
    hideHUD(true);
    if (buildPanel) { buildPanel.destroy(); buildPanel = null; }
    if (flashCone) { flashCone.destroy(); flashCone = null; }
    if (radar) { radar.destroy(); radar = null; }
    var g = scene.add.graphics().setDepth(30);
    g.fillStyle(win ? 0x03281a : 0x28060a, 0.72); g.fillRect(0, 0, W, H);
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
    if (shark) { shark.destroy(); shark = null; }
    if (safeZone) { safeZone.destroy(); safeZone = null; }
    if (escapeLine) { escapeLine.destroy(); escapeLine = null; }
    if (flashCone) { flashCone.destroy(); flashCone = null; }
    if (radar) { radar.destroy(); radar = null; }
    if (buildPanel) { buildPanel.destroy(); buildPanel = null; }
    if (titleUI) { titleUI.destroy(); titleUI = null; }
    if (endUI) { endUI.destroy(); endUI = null; }
    bubblesFx.forEach(function (b) { b.destroy(); }); bubblesFx = [];
    props.forEach(function (pr) { pr.destroy(); }); props = [];
  }

  function addItem(key, x, y, scale, kind, label) {
    var sp = scene.add.image(x, y, key).setDepth(5).setScale(scale || 1).setInteractive({ useHandCursor: true });
    sp.on('pointerdown', function () { collect({ sprite: sp, kind: kind, active: true, x: x, y: y }); });
    var ring = null, lab = null;
    if (kind === 'seaweed' || kind === 'currentItem') {
      ring = scene.add.image(x, y, 'ring').setDepth(4).setScale(0.55).setAlpha(0.9);
      scene.tweens.add({ targets: ring, scale: 0.62, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });
    }
    if (label) {
      lab = makeText(x, y - 52, label, 15, '#ffe27a', 'center').setOrigin(0.5, 0).setDepth(6);
    }
    var it = { sprite: sp, ring: ring, label: lab, kind: kind, active: true, x: x, y: y };
    items.push(it);
    return it;
  }

  function startGame(mode) {
    clearSceneObjects();
    var M = MODES[mode];
    G.mode = mode; G.time = M.time; G.depth = M.depth; G.depthBase = M.depth;
    G.o2 = M.o2; G.health = M.health; G.transitioning = false;
    if (mode === 'gather') G.seaweed = 0; // quest counts 0 -> 12 with exactly 12 tufts
    G.buildOpen = (mode === 'build');
    G.currentGot = 0; G.riding = false; G.safe = false; G.biteCd = 0;
    vel.x = 0; vel.y = 0;
    scene.add.image(640, 360, M.bg).setDepth(0).setDisplaySize(W, H);
    // diver (one canonical sprite, all scenes)
    var start = { build: [470, 420], gather: [640, 330], current: [330, 380], night: [330, 360] }[mode];
    diverHome = { x: start[0], y: start[1] };
    diver = scene.add.image(start[0], start[1], 'diver').setDepth(10).setDisplaySize(250, 131);
    // NOTE: no y-bob tween on the diver — a tween would fight keyboard/tp movement.
    // ambient bubbles
    for (var i = 0; i < 10; i++) {
      var b = scene.add.image(Phaser.Math.Between(60, 1220), Phaser.Math.Between(200, 650), 'bubble')
        .setDepth(3).setScale(Phaser.Math.FloatBetween(0.3, 0.8)).setAlpha(0.5);
      bubblesFx.push(b);
      scene.tweens.add({ targets: b, y: b.y - 180, alpha: 0.1, duration: Phaser.Math.Between(4000, 8000), repeat: -1, delay: i * 400,
        onRepeat: function (tw, t) { t.y = Phaser.Math.Between(450, 650); t.alpha = 0.5; } });
    }
    if (mode === 'build') setupBuild();
    if (mode === 'gather') setupGather();
    if (mode === 'current') setupCurrent();
    if (mode === 'night') setupNight();
    hideHUD(false);
    transTxt.setText(M.title).setVisible(true);
    setTimeout(function () { transTxt.setVisible(false); }, 1800); // wall clock: hides on time even if the game loop runs slow
    toast(M.quest);
    drawHUD();
  }

  function setupBuild() {
    // shelter (centre) + fish trap (right) — gameplay objects on the plate
    var sh = scene.add.image(640, 470, 'shelter').setDepth(4).setDisplaySize(380, 248);
    props.push(sh);
    scene.tweens.add({ targets: sh, alpha: 0.92, duration: 900, yoyo: true, repeat: -1 });
    props.push(scene.add.image(1010, 430, 'trap').setDepth(4).setDisplaySize(250, 192));
    // materials scattered on the sand
    var spots = [
      ['rock', 200, 600], ['rock', 300, 630], ['rock', 880, 620], ['rock', 180, 540],
      ['rock', 1080, 590], ['rock', 430, 610],
      ['metal', 350, 560], ['metal', 760, 640], ['metal', 980, 560], ['metal', 520, 640],
      ['rope', 420, 580], ['rope', 850, 580]
    ];
    spots.forEach(function (s) { addItem(s[0], s[1], s[2], 0.9, s[0], s[0].toUpperCase() + ' [E]'); });
    refreshBuildPanel();
  }

  function refreshBuildPanel() {
    if (buildPanel) { buildPanel.destroy(); buildPanel = null; }
    if (G.mode !== 'build' || !G.buildOpen) return;
    buildPanel = scene.add.container(0, 0).setDepth(30);
    var g = scene.add.graphics();
    panel(g, 24, 130, 300, 330, 0x0a3a4a, 0.92, 0x6ec6e0);
    var t = [
      scene.add.text(174, 146, 'BUILD MENU', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffe27a' }).setOrigin(0.5, 0),
      scene.add.text(44, 190, 'AIR SHELTER', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff' }),
      scene.add.text(44, 226, 'Cost:  ROCK x6   METAL x4   ROPE x2', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '16px', color: '#cfeeff' }),
      scene.add.text(44, 254, 'Have:  ROCK x' + G.rock + '   METAL x' + G.metal + '   ROPE x' + G.rope, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#9dffb0' }),
      scene.add.text(44, 300, 'SHELTER ' + G.shelter + '/3 \u2014 ' + (G.shelter >= 3 ? 'COMPLETE!' : 'WALLS DONE, ROOF NEXT'), { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '16px', color: '#ffe27a' }),
      scene.add.text(44, 330, 'Creates an air pocket to restore oxygen.\nFish trap catches +1 fish every 8s.', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '15px', color: '#cfeeff' }),
      scene.add.text(174, 400, (G.rock >= 6 && G.metal >= 4 && G.rope >= 2 && G.shelter < 3) ? 'BUILD [E] \u2014 READY!' : 'BUILD [E]', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff', backgroundColor: '#2fae4a', padding: { x: 14, y: 8 } }).setOrigin(0.5, 0)
    ];
    buildPanel.add([g].concat(t));
  }

  function setupGather() {
    var spots = [[420, 480], [520, 560], [760, 470], [880, 560], [1010, 480], [300, 420],
                 [620, 590], [1120, 560], [180, 520], [700, 420], [940, 640], [560, 470]];
    spots.forEach(function (s) { addItem('seaweed', s[0], s[1], 0.9, 'seaweed', '[E] COLLECT'); });
    addItem('crab', 240, 560, 1.0, 'crab', '[E] CRAB');
    props.push(scene.add.image(1080, 300, 'fish').setDepth(3).setScale(1.2));
    props.push(scene.add.image(980, 260, 'fish').setDepth(3).setScale(1.0));
    props.push(scene.add.image(1180, 340, 'fish').setDepth(3).setScale(0.9));
  }

  function setupCurrent() {
    var spots = [[1020, 300, 'fish'], [1010, 470, 'fish'], [1080, 600, 'rope']];
    spots.forEach(function (s) { addItem(s[2], s[0], s[1], 1.0, 'currentItem', '[E] GRAB'); });
    for (var i = 0; i < 9; i++) {
      var a = scene.add.text(Phaser.Math.Between(240, 1180), Phaser.Math.Between(180, 620), '\u2192',
        { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '54px', fontStyle: 'bold', color: '#37e8ff' })
        .setDepth(3).setAlpha(0.75);
      arrows.push(a);
      scene.tweens.add({ targets: a, x: a.x + 160, alpha: 0.25, duration: Phaser.Math.Between(1800, 3000), repeat: -1,
        onRepeat: function (tw, t) { t.x = Phaser.Math.Between(240, 500); } });
    }
    toast('STRONG CURRENT \u2014 HOLD ON! Ride it \u2192');
  }

  function setupNight() {
    // flashlight cone from the diver
    flashCone = scene.add.graphics().setDepth(6);
    // shark (blue-grey, glowing eye) — starts right, hunts the diver (faces left, toward the diver)
    shark = scene.add.image(720, 360, 'shark').setDepth(9).setDisplaySize(420, 172);
    shark.setFlipX(false);
    // safe zone (bottom-left) + dashed escape route
    safeZone = scene.add.container(0, 0).setDepth(7);
    var zg = scene.add.graphics();
    zg.lineStyle(3, 0x37e05a, 1); zg.strokeCircle(150, 600, 70);
    zg.fillStyle(0x37e05a, 0.25); zg.fillCircle(150, 600, 70);
    var zt = scene.add.text(150, 540, '\u25B2 SAFE ZONE', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#9dffb0', backgroundColor: '#062a12', padding: { x: 8, y: 4 } }).setOrigin(0.5, 0);
    safeZone.add([zg, zt]);
    scene.tweens.add({ targets: safeZone, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
    escapeLine = scene.add.graphics().setDepth(6);
    // radar (bottom-right)
    radar = scene.add.container(0, 0).setDepth(30);
    var rg = scene.add.graphics();
    rg.lineStyle(3, 0x37e8c8, 1); rg.strokeCircle(1150, 610, 62);
    rg.lineStyle(1, 0x37e8c8, 0.6); rg.strokeCircle(1150, 610, 32);
    rg.lineBetween(1150 - 62, 610, 1150 + 62, 610); rg.lineBetween(1150, 610 - 62, 1150, 610 + 62);
    var rt = scene.add.text(1150, 596, 'YOU \u2022 SHARK', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5, 0);
    radar.add([rg, rt]);
    radar.youDot = scene.add.circle(1150, 610, 5, 0x37e05a).setDepth(31);
    radar.sharkDot = scene.add.circle(1180, 610, 6, 0xff3020).setDepth(31);
    radar.add([radar.youDot, radar.sharkDot]);
    // glowing jellyfish ambience
    [[220, 300], [700, 210], [1050, 260], [1200, 430]].forEach(function (p) {
      var j = scene.add.image(p[0], p[1], 'jelly').setDepth(3).setScale(0.8).setAlpha(0.9);
      props.push(j);
      scene.tweens.add({ targets: j, y: p[1] - 18, duration: 2000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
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
      if (nearShelter && G.rock >= 6 && G.metal >= 4 && G.rope >= 2 && G.shelter < 3) {
        G.shelter = 3; G.rock -= 6; G.metal -= 4; G.rope -= 2;
        G.o2 = Math.min(100, G.o2 + 25);
        sfx('build');
        toast('AIR SHELTER COMPLETE! +25% OXYGEN \u2014 air pocket restored');
        refreshBuildPanel();
        G.transitioning = true;
        scene.time.delayedCall(1200, function () { nextMode(); });
        return;
      }
      if (nearShelter && G.shelter >= 3) { G.o2 = Math.min(100, G.o2 + 15); toast('Air pocket: +15% OXYGEN'); return; }
    }
    var it = nearestItem();
    if (it) collect(it);
  }

  function collect(it) {
    if (!it || it.active === false) return;
    // find the tracked entry (click path passes a fresh object)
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
    var left = keys.A.isDown || cursors.left.isDown;
    var right = keys.D.isDown || cursors.right.isDown;
    var up = keys.W.isDown || cursors.up.isDown;
    var down = keys.S.isDown || cursors.down.isDown;
    var fast = keys.SHIFT.isDown;
    var sp = (fast ? 260 : 150) * dt;
    var ax = (right ? 1 : 0) - (left ? 1 : 0);
    var ay = (down ? 1 : 0) - (up ? 1 : 0);
    // current pushes the diver (scene 3)
    if (G.mode === 'current') {
      ax += 0.9; // 3.4 kn flow to the right
      G.riding = right || fast;
    }
    vel.x += ax * sp * 3; vel.y += ay * sp * 3;
    vel.x *= Math.pow(0.12, dt); vel.y *= Math.pow(0.12, dt); // water drag
    diver.x = clamp(diver.x + vel.x * dt, 50, 1230);
    diver.y = clamp(diver.y + vel.y * dt, 140, 640);
    G.speed = Math.hypot(vel.x, vel.y) / 50;
    if (G.mode === 'current') G.speed += 2.2;
    diver.setFlipX(vel.x < -20);
    diver.setAngle(clamp(vel.y * 0.06, -14, 14));
    // oxygen / hunger / depth
    var drain = 0.22 + (fast ? 0.45 : 0) + (G.mode === 'night' ? 0.1 : 0);
    if (G.mode === 'build' && dist(diver.x, diver.y, 640, 470) < 200 && G.shelter >= 3) drain = -0.9;
    G.o2 = clamp(G.o2 - drain * dt, 0, 100);
    G.hunger = clamp(G.hunger - 0.12 * dt, 0, 100);
    G.depth = (G.depthBase || -18) - (diver.y - 140) / 500 * 12;
    if (G.o2 <= 0) { G.health = clamp(G.health - 2.5 * dt, 0, 100); if (G.health <= 0) { showEnd(false); return; } }
    if (G.hunger <= 0) G.health = clamp(G.health - 0.8 * dt, 0, 100);
    if (G.health <= 0) { showEnd(false); return; }
    // trap fishes over time
    if (G.mode === 'build') {
      G.trapTimer += dt;
      if (G.trapTimer > 8) { G.trapTimer = 0; G.trapFish++; G.fish++; toast('Fish trap: +1 FISH'); }
    }
    // shark AI (night)
    if (G.mode === 'night' && shark) {
      var dx = diver.x - shark.x, dy = diver.y - shark.y;
      var d = Math.hypot(dx, dy) || 1;
      G.sharkDist = d / 28;
      var spd = 165 + (G.o2 < 20 ? 25 : 0); // faster than cruising, slower than a sprint — sprinting is the escape, and it burns O2
      shark.x += dx / d * spd * dt; shark.y += dy / d * spd * dt * 0.7;
      shark.setFlipX(shark.x > diver.x ? false : true); // sprite faces left natively; flip only when the diver is to its right
      shark.setAngle(clamp(dy * 0.05, -10, 10));
      if (flashCone) {
        flashCone.clear();
        flashCone.fillStyle(0xffd76a, 0.22);
        flashCone.fillTriangle(diver.x + 110, diver.y, shark.x, shark.y - 90, shark.x, shark.y + 90);
        flashCone.fillStyle(0xffe9a0, 0.28);
        flashCone.fillTriangle(diver.x + 110, diver.y, diver.x + 420, diver.y - 70, diver.x + 420, diver.y + 70);
      }
      if (escapeLine) {
        escapeLine.clear();
        escapeLine.lineStyle(4, 0x37e05a, 0.9);
        var steps = 8;
        for (var i = 0; i < steps; i++) {
          var t0 = i / steps, t1 = (i + 0.5) / steps;
          if (i % 2 === 0) escapeLine.lineBetween(
            diver.x + (150 - diver.x) * t0, diver.y + (600 - diver.y) * t0,
            diver.x + (150 - diver.x) * t1, diver.y + (600 - diver.y) * t1);
        }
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
      // safe zone: generous radius + the whole bottom-left corner counts
      // (a fast swim can step over a small circle in one frame)
      if (dist(diver.x, diver.y, 150, 600) < 120 || (diver.x < 240 && diver.y > 520)) {
        G.safe = true; toast('SAFE ZONE REACHED!'); checkObjective();
      }
    }
    // low-O2 warning
    if (G.o2 < 20 && Math.floor(G.elapsed * 2) % 2 === 0) toast('OXYGEN LOW \u2014 REFILL SOON!');
    // prompt for nearest item
    var near = nearestItem();
    if (near) promptTxt.setText('[E] ' + near.kind.toUpperCase());
    else if (G.mode === 'build' && dist(diver.x, diver.y, 640, 470) < 260 && G.shelter < 3)
      promptTxt.setText(G.rock >= 6 && G.metal >= 4 && G.rope >= 2 ? '[E] BUILD THE ROOF!' : 'Need ROCK ' + G.rock + '/6  METAL ' + G.metal + '/4  ROPE ' + G.rope + '/2');
    else promptTxt.setText('');
    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) toastTxt.setText(''); }
    drawHUD();
  }
})();

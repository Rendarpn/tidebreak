// TIDEBREAK — hud: per-scene HUD build/draw, title + end screens, toasts.
'use strict';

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
  // v16: SCORE + RANK chip (below the quest column, clear of HUD panels)
  T.score = reg('gather', makeText(1030, 336, 'SCORE 0', 20, '#ffe27a'));
  T.rank = reg('gather', makeText(1030, 360, 'RANK: NOVICE', 15, '#ffffff'));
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
  // v16: SCORE + RANK chip (top, between the O2 panel and the DAY panel)
  N.score = reg('night', makeText(408, 20, 'SCORE 0', 20, '#ffe27a'));
  N.rank = reg('night', makeText(408, 44, 'RANK: NOVICE', 13, '#ffffff'));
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
  // v16: SCORE + RANK chip (top, between the title panel and the clock)
  B.score = reg('build', makeText(856, 20, 'SCORE 0', 20, '#ffe27a'));
  B.rank = reg('build', makeText(856, 44, 'RANK: NOVICE', 13, '#ffffff'));
  // v15: big red threat banner (replaces the small v13 chip) — centre of
  // the open water, clear of the health/food panel above (ends y148),
  // the dome below (top ~308), the shark patrol (left edge >= 852) and
  // the diver. Display only, no mechanic.
  B.nightChip1 = reg('build', makeText(590, 163, 'SHARK PATROLS AT NIGHT', 24, '#ffffff', 'center').setOrigin(0.5, 0));
  B.nightChip2 = reg('build', makeText(590, 190, 'NIGHT IN 9H 13M', 20, '#ffe27a', 'center').setOrigin(0.5, 0));
  // build menu (left panel) — v12: 3 craftable items, select with 1-3 / click
  // v15: bigger, bolder menu text — title 30px, item names 21px, cost 17px
  // (21px, not 23px: '3 · SHARK REPELLENT ✓' would overflow the 280px row)
  reg('build', makeText(174, 194, 'BUILD MENU', 30, '#ffe27a', 'center').setOrigin(0.5, 0));
  B.rowTitle = []; B.rowCost = []; B.rowFx = []; B.rowHave = [];
  for (var ri = 0; ri < 3; ri++) {
    B.rowTitle.push(reg('build', makeText(44, BUILD_ROWS[ri] + 4, '', 21, '#ffffff')));
    B.rowCost.push(reg('build', makeText(44, BUILD_ROWS[ri] + 29, '', 17, '#cfeeff')));
    B.rowFx.push(reg('build', makeText(44, BUILD_ROWS[ri] + 49, '', 14, '#ffe9b0')));
    B.rowHave.push(reg('build', makeText(44, BUILD_ROWS[ri] + 67, '', 13, '#9dffb0')));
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
  // v16: SCORE + RANK chip (top, between the O2 panel and the DAY panel)
  C.score = reg('current', makeText(340, 20, 'SCORE 0', 20, '#ffe27a'));
  C.rank = reg('current', makeText(340, 44, 'RANK: NOVICE', 13, '#ffffff'));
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
    panel(g, 1020, 330, 244, 54, 0x06283a, 0.85, 0xffd76a); // v16: score chip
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
    T.score.setText('SCORE ' + G.score); // v16
    T.rank.setText('RANK: ' + rankFor(G.score)); // v16
    drawHotbar('gather');
  }

  if (G.mode === 'night') {
    panel(g, 16, 14, 380, 170, 0x0a0f1e, 0.9, 0x3a5a7a);
    bar(g, 40, 62, 250, 18, G.o2 / 100, 0xff3020);
    panel(g, 560, 14, 160, 40, 0x06283a, 0.85, 0x2a6a86);
    panel(g, 398, 14, 162, 54, 0x0a0f1e, 0.9, 0xffd76a); // v16: score chip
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
    T.score.setText('SCORE ' + G.score); // v16
    T.rank.setText('RANK: ' + rankFor(G.score)); // v16
  }

  if (G.mode === 'build') {
    panel(g, 440, 14, 400, 40, 0x06283a, 0.9, 0xffd76a);
    panel(g, 846, 14, 160, 54, 0x06283a, 0.85, 0xffd76a); // v16: score chip
    panel(g, 16, 14, 300, 140, 0x06283a, 0.85, 0x2a6a86);
    bar(g, 40, 62, 200, 20, G.o2 / 100, G.o2 > 40 ? 0x2ee6c8 : 0xffb020);
    panel(g, 440, 64, 300, 84, 0x06283a, 0.85, 0x2a6a86);
    panel(g, 1010, 14, 254, 40, 0x06283a, 0.85, 0x2a6a86);
    // v15: big red threat banner — centre open water (340,156,500,62),
    // clear of HUD above, dome/diver below, shark patrol to the right.
    panel(g, 340, 156, 500, 62, 0xc81e1e, 0.92, 0xffd76a);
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
      T.rowCost[ri2].setText(costStr(it2)); // v15: no 'Cost:' prefix — 17px would overflow the 280px row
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
    T.score.setText('SCORE ' + G.score); // v16
    T.rank.setText('RANK: ' + rankFor(G.score)); // v16
    drawHotbar('build');
  }

  if (G.mode === 'current') {
    panel(g, 16, 14, 300, 110, 0x06283a, 0.85, 0x2a6a86);
    panel(g, 330, 14, 170, 54, 0x06283a, 0.85, 0xffd76a); // v16: score chip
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
    T.score.setText('SCORE ' + G.score); // v16
    T.rank.setText('RANK: ' + rankFor(G.score)); // v16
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
    'SCORE ' + G.score + '  \u2014  RANK: ' + rankFor(G.score) + '\n' +
    'TIME DIVED ' + fmt(G.playSecs) + 's    OXYGEN LEFT ' + fmt(G.o2) + '%    HEALTH ' + fmt(G.health) + '%';
  var t3 = scene.add.text(640, 340, stats, { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ffe27a', align: 'center', stroke: '#03263a', strokeThickness: 4 }).setOrigin(0.5);
  var t4 = scene.add.text(640, 470, 'PRESS R OR CLICK TO DIVE AGAIN', { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
  scene.tweens.add({ targets: t4, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });
  endUI.add([t1, t2, t3, t4]);
  if (win) sfx('win');
}

function toast(msg) { G.msg = msg; G.msgT = 3; if (toastTxt) toastTxt.setText(msg); }

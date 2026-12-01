// TIDEBREAK — player: startGame (scene entry, diver spawn, per-scene setup).
'use strict';

function startGame(mode) {
  clearSceneObjects();
  var M = MODES[mode];
  G.mode = mode; G.time = M.time; G.depth = M.depth; G.depthBase = M.depth;
  G.o2 = M.o2; G.health = M.health; G.transitioning = false;
  if (mode === 'gather') G.seaweed = 0; // quest counts 0 -> 12 with exactly 12 tufts
  G.buildOpen = (mode === 'build');
  if (mode === 'build') { G.buildSel = 0; G.o2Tank = false; G.repel = false; G.score = 0; G.jellyCd = 0; }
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

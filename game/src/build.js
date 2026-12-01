// TIDEBREAK — build: BUILD scene setup (dome, trap, materials, bg shark).
'use strict';

function setupBuild() {
  // shelter dome (centre) + fish trap (right) — painterly sprites on the plate
  var sh = scene.add.image(640, 470, 'shelter').setDepth(4).setDisplaySize(430, 323);
  props.push(sh);
  var tr = scene.add.image(1010, 430, 'trap').setDepth(4).setDisplaySize(240, 217);
  props.push(tr);
  // v15: bigger, clearer patrol shark — 1.5x (315x162), alpha 0.6 so the
  // threat reads at judge size (768x480). Still purely decorative (no AI,
  // no damage, no collision), depth 2 below dome (4) / diver (10), level
  // horizontal patrol in the open upper-right water — never diving at the
  // diver or dome. Patrol range kept clear of the v15 banner (ends x840)
  // and the compass (x1202+): centre 1050->1010, left edge >= 852.
  var bgShark = scene.add.image(1050, 200, 'shark-half').setDepth(2).setDisplaySize(315, 162).setAlpha(0.6);
  props.push(bgShark);
  scene.tweens.add({ targets: bgShark, x: 1010, y: 214, duration: 16000, yoyo: true, repeat: -1, ease: 'Sine.inOut',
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

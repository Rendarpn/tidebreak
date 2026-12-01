// TIDEBREAK — input: E/click interaction, collection, objectives, scene flow.
'use strict';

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
  addScore(10); // v16: +10 per item collected (any kind)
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
    addScore(25); // v16: +25 surviving the build scene
    G.transitioning = true;
    scene.time.delayedCall(1200, function () { nextMode(); }); return;
  }
  if (G.mode === 'gather' && G.seaweed >= 12) {
    addScore(25); // v16: +25 surviving the gather scene
    toast('QUEST COMPLETE: SEAWEED 12/12!'); sfx('win');
    G.transitioning = true;
    scene.time.delayedCall(force ? 100 : 1200, function () { nextMode(); }); return;
  }
  if (G.mode === 'current' && G.currentGot >= 3) {
    addScore(25); // v16: +25 surviving the current scene
    toast('CURRENT RIDDEN! 3/3 items'); sfx('win');
    G.transitioning = true;
    scene.time.delayedCall(force ? 100 : 1200, function () { nextMode(); }); return;
  }
  if (G.mode === 'night' && G.safe) { addScore(25); showEnd(true); return; } // v16: +25 surviving the night
}

function nextMode() {
  if (G.mode === 'build') startGame('gather');
  else if (G.mode === 'gather') startGame('current');
  else if (G.mode === 'current') startGame('night');
  else if (G.mode === 'night') showEnd(true);
}

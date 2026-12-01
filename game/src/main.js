// TIDEBREAK — main (bootstrap): Phaser config, scene create, game start.
// Loaded LAST; all other modules are already defined when this runs.
// NOTE: `new Phaser.Game(config);` is the last line of the config chunk
// (moved whole from the original) — exactly ONE Game instance.
'use strict';

// ---------------- Phaser ----------------
var config = {
  type: Phaser.AUTO, parent: 'wrap', width: W, height: H,
  backgroundColor: '#04121f',
  physics: { default: 'arcade' },
  scene: { preload: preload, create: create, update: update }
};
new Phaser.Game(config);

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

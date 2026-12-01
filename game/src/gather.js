// TIDEBREAK — gather: GATHER scene setup (12 seaweed tufts + crab).
'use strict';

function setupGather() {
  var spots = [[420, 480], [520, 560], [760, 470], [880, 560], [1010, 480], [300, 420],
               [620, 590], [1120, 560], [180, 520], [700, 420], [940, 640], [560, 470]];
  spots.forEach(function (s) { addItem('item-seaweed', s[0], s[1], 64, 87, 'seaweed', null); });
  addItem('crab', 240, 560, 120, 115, 'crab', '[E]', 0.95);
  props.push(scene.add.image(1080, 300, 'item-fish').setDepth(3).setDisplaySize(84, 48));
  props.push(scene.add.image(980, 260, 'item-fish').setDepth(3).setDisplaySize(70, 40));
  props.push(scene.add.image(1180, 340, 'item-fish').setDepth(3).setDisplaySize(62, 35));
  // v16: JELLYFISH ARE A REAL THREAT NOW — 3 of them, drifting in open
  // water, kept clear of every seaweed tuft, the crab and the spawn so the
  // diver can always steer around them (nearest tuft is >140 px away;
  // sting radius is 55 px). They pulse (scale tween) and flash when the
  // diver comes close (loop.js); the warning text follows the diver.
  // Positions sit on CLEAR plate water: (430,210) avoids the plate's two
  // painted purple jellies at the left (~230,235 / ~335,270) — an earlier
  // (200,300) sat on top of one and read as a single muddled blob.
  [[430, 210], [640, 180], [1150, 300]].forEach(function (p) {
    var j = scene.add.image(p[0], p[1], 'jelly').setDepth(3).setScale(0.85).setAlpha(0.9);
    jellies.push(j);
    props.push(j);
    scene.tweens.add({ targets: j, y: p[1] - 18, scale: 0.98, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  });
  jellyWarn = scene.add.text(640, 240, '\u26A0 JELLYFISH \u2014 AVOID!', {
    fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '20px', fontStyle: 'bold',
    color: '#ff8080', backgroundColor: '#3a0a0a', padding: { x: 10, y: 5 }
  }).setOrigin(0.5, 0).setDepth(46).setVisible(false);
}

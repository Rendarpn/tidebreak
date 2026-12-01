// TIDEBREAK — night: NIGHT scene setup (moon, flashlight cone, shark, safe zone, radar).
'use strict';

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

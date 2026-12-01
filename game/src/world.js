// TIDEBREAK — world: asset preload, drawing helpers, scene-object helpers.
'use strict';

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
  jellies = []; // images themselves are in props, destroyed above
  if (jellyWarn) { jellyWarn.destroy(); jellyWarn = null; }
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

// ---------------- helpers ----------------
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

function fmt(n) { return Math.max(0, Math.round(n)); }

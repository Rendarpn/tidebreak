// TIDEBREAK — loop: per-frame update (movement, poses, O2, shark AI, cone).
'use strict';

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
  // v16: JELLYFISH STING (gather only) — -5 HP per touch, 1 s cooldown,
  // sting radius 55 px; warning + flashing jelly inside 190 px. The
  // diver can always steer clear: jellies sit >140 px from every tuft.
  if (G.mode === 'gather' && jellies.length) {
    G.jellyCd = Math.max(0, G.jellyCd - dt);
    var jd = 1e9, nj = null;
    jellies.forEach(function (j) { var d = dist(diver.x, diver.y, j.x, j.y); if (d < jd) { jd = d; nj = j; } });
    if (nj) {
      if (jd < 190) {
        nj.setAlpha(0.55 + 0.45 * Math.abs(Math.sin(time / 120)));
        if (jellyWarn) { jellyWarn.setVisible(true); jellyWarn.setPosition(clamp(diver.x, 130, 1150), diver.y - 95); }
      } else {
        nj.setAlpha(0.9);
        if (jellyWarn) jellyWarn.setVisible(false);
      }
      if (jd < 55 && G.jellyCd <= 0) {
        G.jellyCd = 1.0; G.health = clamp(G.health - 5, 0, 100);
        sfx('hurt'); toast('JELLYFISH STING! -5 HEALTH \u2014 KEEP YOUR DISTANCE!');
        scene.cameras.main.shake(150, 0.008);
      }
    }
  } else if (jellyWarn) jellyWarn.setVisible(false);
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
      var CN = 70, ci, ct, cx, cy, cr, ca, fall;
      // v16 cone falloff: the beam DIES at ~72% of its length, well short
      // of the shark's nose (v11 stayed bright to 70% and only reached 0
      // AT the nose, so the bright tip piled onto the nose and blurred
      // its line). Full strength to 45%, smoothstep fade to zero at 72%.
      var coneFall = function (ct) {
        if (ct <= 0.45) return 1;
        var u = (ct - 0.45) / 0.27;
        if (u >= 1) return 0;
        return 1 - u * u * (3 - 2 * u);
      };
      for (ci = 0; ci < CN; ci++) {
        ct = ci / (CN - 1);
        cx = tx + aux * beamLen * ct; cy = ty + auy * beamLen * ct;
        // gentle radius wobble so the beam's silhouette is never a
        // perfectly straight line (the kit's edge is ragged gold dust)
        cr = (10 + 185 * Math.pow(ct, 1.15)) * (1 + 0.06 * Math.sin(ci * 2.7) + 0.04 * Math.sin(ci * 5.3));
        fall = coneFall(ct);
        ca = 0.055 * fall;
        flashCone.fillStyle(0xffd76a, ca * 0.55);
        flashCone.fillCircle(cx, cy, cr * 1.3);
        flashCone.fillStyle(0xffe9a0, ca);
        flashCone.fillCircle(cx, cy, cr);
      }
      // v16: the head wash shrinks with the beam — smaller (r60/40) and
      // fainter, so its edge stops ~30 px short of the nose (was r115/70,
      // reaching past the nose). The glowing orange eye is untouched.
      var headX = shark.x + (shark.flipX ? 140 : -140), headY = shark.y - 10;
      flashCone.fillStyle(0xffd76a, 0.03); flashCone.fillCircle(headX, headY, 60);
      flashCone.fillStyle(0xffe9a0, 0.04); flashCone.fillCircle(headX, headY, 40);
      flashCone.fillStyle(0xfff6c8, 0.9); flashCone.fillCircle(tx, ty, 10);
      // dense plankton motes, placed inside the beam from their t/s fractions
      // v16: each mote fades on the same curve as the beam, so no bright
      // motes survive past 72% to speckle the shark's nose (was flat 0.95).
      plankton.forEach(function (pt) {
        var pd = pt.t * beamLen, pw = 140 * pt.t * pt.s;
        flashCone.fillStyle(0xffdf6e, 0.95 * coneFall(pt.t));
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
  // v15: build prompt at y=232 (was 168) — the red threat banner now
  // occupies y156-218, and the prompt must clear it and the dome (top ~308).
  promptTxt.setY(G.mode === 'build' ? 232 : 584);
  if (near) promptTxt.setText('[E] ' + near.kind.toUpperCase());
  else if (G.mode === 'build' && dist(diver.x, diver.y, 640, 470) < 260 && !isBuilt(BUILD_ITEMS[G.buildSel].key) && canAfford(BUILD_ITEMS[G.buildSel]))
    promptTxt.setText('[E] BUILD ' + BUILD_ITEMS[G.buildSel].name + '!');
  else promptTxt.setText('');
  if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) toastTxt.setText(''); }
  drawHUD();
}

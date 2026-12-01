// TIDEBREAK — crafting: build-menu recipes (BUILD_ITEMS) + cost/afford/build.
'use strict';

// ---------------- build menu items (v12) ----------------
// Three craftable answers to the deep's dangers. Costs use the materials
// already scattered in the build scene (extra metal/rope pickups were
// added in setupBuild so all three are buildable in one run:
// shelter 6/4/2 + tank 2/1 + repellent 2 fish/2 metal = 8 metal, 3 rope).
var BUILD_ITEMS = [
  { key: 'shelter', name: 'AIR SHELTER', cost: [['rock', 6], ['metal', 4], ['rope', 2]], fx: 'Air pocket: +25% O2 inside' },
  { key: 'o2tank', name: 'OXYGEN TANK', cost: [['metal', 2], ['rope', 1]], fx: 'O2 +30%, drain 30% slower' },
  { key: 'repel', name: 'SHARK REPELLENT', cost: [['fish', 2], ['metal', 2]], fx: 'Shark 40% slower at night' }
];

var BUILD_ROWS = [228, 320, 412]; // shared by HUD text + draw + click zones

function costStr(it) { return it.cost.map(function (c) { return c[0].toUpperCase() + ' \u00D7' + c[1]; }).join('   '); }

function canAfford(it) { return it.cost.every(function (c) { return G[c[0]] >= c[1]; }); }

function isBuilt(key) {
  if (key === 'shelter') return G.shelter >= 3;
  if (key === 'o2tank') return G.o2Tank;
  if (key === 'repel') return G.repel;
  return false;
}

function haveStr(it) {
  // v15: single-space joins — at 14px the 3-space version overflowed the
  // 280px row (right edge 342 vs panel edge 324); values unchanged.
  return it.cost.map(function (c) { return c[0].toUpperCase() + ' ' + G[c[0]] + '/' + c[1]; }).join(' ') +
    ((canAfford(it) && !isBuilt(it.key)) ? ' \u2713 READY' : '');
}

function missingStr(it) {
  return it.cost.filter(function (c) { return G[c[0]] < c[1]; })
    .map(function (c) { return c[0].toUpperCase() + ' \u00D7' + (c[1] - G[c[0]]); }).join(' + ');
}

// Build the selected menu item (E at the dome, or click on BUILD).
// Shelter keeps its old behaviour exactly (complete + transition);
// the two new items apply a real, lasting effect and stay in build.
function buildSelected() {
  var it = BUILD_ITEMS[G.buildSel];
  if (isBuilt(it.key)) { toast(it.name + ' already built'); return false; }
  if (!canAfford(it)) { toast('Need ' + missingStr(it) + ' for ' + it.name); return false; }
  it.cost.forEach(function (c) { G[c[0]] -= c[1]; });
  addScore(50); // v16: +50 per build finished (any of the 3 items)
  if (it.key === 'shelter') {
    G.shelter = 3;
    addScore(25); // v16: +25 surviving the build scene (this branch transitions directly)
    G.o2 = Math.min(100, G.o2 + 25);
    sfx('build');
    toast('AIR SHELTER COMPLETE! +25% OXYGEN \u2014 air pocket restored');
    refreshBuildPanel();
    G.transitioning = true;
    scene.time.delayedCall(1200, function () { nextMode(); });
    return true;
  }
  if (it.key === 'o2tank') {
    G.o2Tank = true;
    G.o2 = Math.min(100, G.o2 + 30);
    sfx('build');
    toast('OXYGEN TANK INSTALLED! +30% O2, drain 30% slower');
  }
  if (it.key === 'repel') {
    G.repel = true;
    sfx('build');
    toast('SHARK REPELLENT DEPLOYED! Shark hunts 40% slower');
  }
  refreshBuildPanel();
  return true;
}

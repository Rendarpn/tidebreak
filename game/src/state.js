/* TIDEBREAK — The Last Light  (REBUILD v2, 1 Des 2026)
 * Underwater survival, DAY 3. Four composed scenes (locked concept frames):
 *  1 BUILD  12:34 — finish the Air Shelter (rock x6 / metal x4 / rope x2)
 *  2 GATHER 13:24 — collect seaweed 12/12 (+ crab)
 *  3 CURRENT 15:40 — ride the 3.4 kn current, grab 3 items in the flow
 *  4 NIGHT  21:47 — shark hunt, escape to the SAFE ZONE
 * Visuals v2: backgrounds are clean painterly plates re-drawn by an image
 * model from the locked concept paintings (ss1-v160..ss4-v161); sprites are
 * chroma-keyed from model-drawn magenta sheets of the same diver/shark/crab.
 * Gameplay logic is unchanged from v1 (verified full playthrough, 0 errors).
 * No network at runtime: Phaser is vendored, all art is local.
 */
// TIDEBREAK — state: canvas size, URL params, game state G, scene tables,
// shared scene-object handles. Loaded FIRST; every other module reads these.
'use strict';

// ---------------- state ----------------
var G = {
  mode: 'title',            // title | build | gather | current | night | victory | gameover
  o2: 75, health: 90, hunger: 60, food: 12,
  seaweed: 3, fish: 3, crab: 0, rock: 0, metal: 0, rope: 0,
  shelter: 2, trapFish: 3, currentGot: 0, currentNeed: 3,
  buildSel: 0, o2Tank: false, repel: false,
  depth: -18, speed: 0, sharkDist: 12, time: '12:34',
  elapsed: 0, playSecs: 0, muted: false, startedAt: 0,
  msg: '', msgT: 0, buildOpen: true, riding: false, safe: false,
  trapTimer: 0, biteCd: 0, shakeT: 0, transitioning: false,
  score: 0, jellyCd: 0
};

var MODES = {
  build:   { bg: 'bg-build',   time: '12:34', depth: -18, o2: 75, health: 90, temp: 24, kn: 0.8,
             quest: 'FINISH THE AIR SHELTER', next: 'NEXT: GATHER SEAWEED', title: 'DAY 3 \u2022 12:34 \u2014 BUILD THE SHELTER',
             tint: 0xfff0c8, flip: true },
  gather:  { bg: 'bg-day',     time: '13:24', depth: -18, o2: 72, health: 92, temp: 28, kn: 1.2,
             quest: 'GATHER SEAWEED \u2014 12 TUFTS', next: 'NEXT: RIDE THE CURRENT \u2192', title: 'DAY 3 \u2022 13:24 \u2014 GATHER',
             tint: 0xffffff, flip: true },
  current: { bg: 'bg-current', time: '15:40', depth: -42, o2: 64, health: 85, temp: 9, kn: 3.4,
             quest: 'RIDE THE CURRENT \u2192', next: 'NEXT: SURVIVE THE NIGHT', title: 'DAY 3 \u2022 15:40 \u2014 THE CURRENT',
             tint: 0xd8f4ff, flip: false },
  night:   { bg: 'bg-night',   time: '21:47', depth: -32, o2: 34, health: 78, temp: 14, kn: 0.6,
             quest: 'SURVIVE THE NIGHT', next: 'REACH THE SAFE ZONE', title: 'DAY 3 \u2022 21:47 \u2014 NIGHT SHARK',
             tint: 0xbfd9ff, flip: true }
};

var W = 1280, H = 720;

var params = new URLSearchParams(location.search);

var DEBUG = params.get('debug') === '1' || params.get('scene') !== null;

var scene, diver, diverTex = '', diverShadow, shark, sharkTex = '', items = [], rings = [], arrows = [], bubblesFx = [], props = [];

var hud = {}, buildPanel = null, promptTxt = null, toastTxt = null, transTxt = null, grain = null;

var keys, cursors, safeZone, escapeLine, radar, flashCone, flashlight, grip, vign, titleUI = null, titleOverlay = null, endUI = null, endOverlay = null;

var vel = { x: 0, y: 0 };

var diverHome = { x: 640, y: 360 };

var trapLabel = null;

var plankton = []; // fixed gold motes inside the night flashlight cone

var jellies = []; // v16: gather-scene jellyfish (real threat, not decor)
var jellyWarn = null; // v16: "JELLYFISH — AVOID!" warning text (gather)

// v16 SCORE + RANK: +10 per item collected, +50 per build finished,
// +25 per scene survived. Rank bands: 0-99 NOVICE, 100-249 DIVER,
// 250-499 EXPERT DIVER, 500+ MASTER DIVER. Display + logic only —
// no win/lose, O2, health, food or drain mechanic is touched.
function rankFor(s) {
  if (s >= 500) return 'MASTER DIVER';
  if (s >= 250) return 'EXPERT DIVER';
  if (s >= 100) return 'DIVER';
  return 'NOVICE';
}

function addScore(n) { G.score += n; }

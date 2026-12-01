// TIDEBREAK — audio: synthesized SFX (beep/sfx) + underwater ambience pad.
'use strict';

// ---------------- audio (synthesized, no files) ----------------
var AC = null;

function beep(freq, dur, type, vol) {
  if (G.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch (e) { /* audio unavailable — game continues silently */ }
}

function sfx(kind) {
  if (kind === 'pick') { beep(660, 0.12, 'sine', 0.09); setTimeout(function () { beep(880, 0.14, 'sine', 0.09); }, 70); }
  if (kind === 'build') { beep(220, 0.2, 'square', 0.06); setTimeout(function () { beep(330, 0.25, 'square', 0.06); }, 120); }
  if (kind === 'alarm') { beep(180, 0.3, 'sawtooth', 0.07); }
  if (kind === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, 0.3, 'sine', 0.09); }, i * 140); }); }
  if (kind === 'hurt') { beep(110, 0.25, 'sawtooth', 0.09); }
}

// ---------------- ambience (soft underwater pad + bubble blips, replaces bare beeps) ----------------
var ambStarted = false, ambGain = null, ambTimer = null;

function startAmbience() {
  if (ambStarted) return; ambStarted = true;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    ambGain = AC.createGain(); ambGain.gain.value = 0;
    var filt = AC.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 320;
    var o1 = AC.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
    var o2 = AC.createOscillator(); o2.type = 'sine'; o2.frequency.value = 82.5;
    var g1 = AC.createGain(); g1.gain.value = 0.5;
    var g2 = AC.createGain(); g2.gain.value = 0.28;
    var lfo = AC.createOscillator(); lfo.frequency.value = 0.07;
    var lg = AC.createGain(); lg.gain.value = 0.012;
    lfo.connect(lg); lg.connect(ambGain.gain);
    o1.connect(g1); g1.connect(filt); o2.connect(g2); g2.connect(filt);
    filt.connect(ambGain); ambGain.connect(AC.destination);
    ambGain.gain.linearRampToValueAtTime(G.muted ? 0 : 0.035, AC.currentTime + 3);
    o1.start(); o2.start(); lfo.start();
    ambTimer = setInterval(function () {
      if (G.muted || !AC) return;
      try { beep(280 + Math.random() * 420, 0.18, 'sine', 0.015); } catch (e) { /* silent */ }
    }, 3400);
  } catch (e) { /* audio unavailable — game continues silently */ }
}

function setAmbienceMuted(m) {
  if (ambGain && AC) { try { ambGain.gain.setValueAtTime(m ? 0 : 0.035, AC.currentTime); } catch (e) { /* silent */ } }
}

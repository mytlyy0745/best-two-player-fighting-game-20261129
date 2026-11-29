/* audio.js — synthesized WebAudio sounds, no audio files.
   Tiny and tasteful: a thud for hits, a metallic tick for blocks, a whoosh
   for specials, a bell for round starts, a short jingle for the win.
   The context is created lazily on the first user gesture. */

var AudioSys = (function () {
  var ctx = null;
  var enabled = true;

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); }

  // One oscillator blip with a pitch slide and a quick decay.
  function tone(freq, endFreq, dur, type, vol) {
    if (!enabled) return;
    var c = ensure();
    if (!c) return;
    var t0 = c.currentTime;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  // Filtered noise burst for impacts.
  function noise(dur, vol, cutoff) {
    if (!enabled) return;
    var c = ensure();
    if (!c) return;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cutoff || 1200;
    var g = c.createGain();
    g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
  }

  function playHit(heavy) {
    if (heavy) { noise(0.12, 0.22, 900); tone(160, 60, 0.14, 'triangle', 0.2); }
    else { noise(0.07, 0.14, 1600); tone(220, 110, 0.08, 'square', 0.1); }
  }
  function playBlock() { tone(880, 620, 0.06, 'square', 0.08); noise(0.04, 0.06, 3000); }
  function playSpecial() { tone(300, 900, 0.22, 'sawtooth', 0.09); noise(0.2, 0.08, 2400); }
  function playJump() { tone(280, 420, 0.1, 'sine', 0.05); }
  function playBell() { tone(1240, 1240, 0.5, 'sine', 0.14); tone(1860, 1860, 0.4, 'sine', 0.06); }
  function playWin() {
    var notes = [523, 659, 784, 1046];
    notes.forEach(function (n, i) {
      setTimeout(function () { tone(n, n, 0.22, 'triangle', 0.12); }, i * 130);
    });
  }
  function playKO() { tone(90, 40, 0.5, 'sawtooth', 0.16); noise(0.3, 0.18, 500); }

  return {
    unlock: unlock, playHit: playHit, playBlock: playBlock,
    playSpecial: playSpecial, playJump: playJump, playBell: playBell,
    playWin: playWin, playKO: playKO
  };
})();

/* arena.js — the dusk ember-rooftop stage.
   Muted purple-orange sky, a low-contrast skyline, a flat rooftop with a clear
   ground line, and slow drifting embers. The background stays darker and
   lower-contrast than the fighters so it never fights the sprites.
   Cosmetic randomness comes from a seeded RNG, so renders are reproducible. */

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var Arena = (function () {
  var buildings = [];   // {x, w, h, windows: [{x, y, lit}]}
  var embers = [];      // {x, y, r, speed, drift, phase}
  var rng = mulberry32(20261129);

  function init(seed) {
    rng = mulberry32(seed || 20261129);
    buildings = [];
    var x = -20;
    while (x < 1300) {
      var w = 50 + rng() * 90;
      var h = 60 + rng() * 150;
      var wins = [];
      var cols = Math.floor(w / 18);
      var rows = Math.floor(h / 22);
      for (var c = 0; c < cols; c++) {
        for (var r = 0; r < rows; r++) {
          if (rng() < 0.28) wins.push({ x: x + 6 + c * 18, y: GROUND_Y - 96 - h + 10 + r * 22, lit: rng() < 0.6 });
        }
      }
      buildings.push({ x: x, w: w, h: h, windows: wins });
      x += w + 4 + rng() * 22;
    }
    embers = [];
    for (var i = 0; i < 42; i++) {
      embers.push({
        x: rng() * 1280, y: 60 + rng() * 330, r: 1 + rng() * 2.2,
        speed: 0.15 + rng() * 0.45, drift: (rng() - 0.5) * 0.5, phase: rng() * Math.PI * 2
      });
    }
  }

  function updateEmbers() {
    for (var i = 0; i < embers.length; i++) {
      var e = embers[i];
      e.y -= e.speed;
      e.x += e.drift + Math.sin(e.phase) * 0.2;
      e.phase += 0.02;
      if (e.y < 40) { e.y = 380; e.x = rng() * 1280; }
      if (e.x < 0) e.x = 1280;
      if (e.x > 1280) e.x = 0;
    }
  }

  function draw(ctx, t) {
    // --- dusk sky ---
    var sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#2a1638');
    sky.addColorStop(0.45, '#57233f');
    sky.addColorStop(0.75, '#8a3b2e');
    sky.addColorStop(1, '#c96a2e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, GROUND_Y);

    // --- distant skyline, dark and low contrast ---
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      ctx.fillStyle = '#2c1830';
      ctx.fillRect(b.x, GROUND_Y - 96 - b.h, b.w, b.h + 96);
      ctx.fillStyle = '#3a2138';
      ctx.fillRect(b.x, GROUND_Y - 96 - b.h, b.w, 4);
      for (var j = 0; j < b.windows.length; j++) {
        var w = b.windows[j];
        ctx.fillStyle = w.lit ? 'rgba(255, 196, 110, 0.5)' : 'rgba(120, 90, 130, 0.35)';
        ctx.fillRect(w.x, w.y, 8, 11);
      }
    }
    // antenna blinking light on one tower
    ctx.fillStyle = (Math.floor(t / 30) % 2 === 0) ? '#ff5a4e' : '#7a2a26';
    ctx.fillRect(622, GROUND_Y - 96 - 208, 4, 4);

    // --- low sun, hazy: drawn after the skyline so its disc stays visible ---
    var sunX = 980, sunY = 235;
    var glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255, 190, 110, 0.85)');
    glow.addColorStop(0.35, 'rgba(255, 140, 70, 0.35)');
    glow.addColorStop(1, 'rgba(255, 140, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    // --- rooftop floor ---
    var floor = ctx.createLinearGradient(0, GROUND_Y, 0, 480);
    floor.addColorStop(0, '#4a2c3a');
    floor.addColorStop(0.12, '#3c2432');
    floor.addColorStop(1, '#241626');
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND_Y, 1280, 80);
    // ground line
    ctx.fillStyle = '#ff8a3c';
    ctx.fillRect(0, GROUND_Y - 2, 1280, 3);
    ctx.fillStyle = 'rgba(255, 150, 70, 0.25)';
    ctx.fillRect(0, GROUND_Y + 1, 1280, 2);
    // floor seams + a roof vent and AC unit for depth
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (var s = 160; s < 1280; s += 160) ctx.fillRect(s, GROUND_Y + 14, 2, 66);
    ctx.fillStyle = '#33202e';
    ctx.fillRect(96, GROUND_Y - 34, 74, 34);
    ctx.fillStyle = '#241624';
    ctx.fillRect(104, GROUND_Y - 42, 58, 8);
    ctx.fillStyle = '#33202e';
    ctx.fillRect(1120, GROUND_Y - 26, 84, 26);
    ctx.fillStyle = '#1d1220';
    ctx.fillRect(1128, GROUND_Y - 20, 68, 3);

    // --- drifting embers ---
    for (var k = 0; k < embers.length; k++) {
      var e = embers[k];
      var tw = 0.45 + 0.4 * Math.sin(e.phase * 2);
      ctx.fillStyle = 'rgba(255, ' + Math.floor(140 + 60 * tw) + ', 60, ' + tw.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { init: init, draw: draw, updateEmbers: updateEmbers };
})();

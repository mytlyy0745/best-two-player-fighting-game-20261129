/* effects.js — hit sparks, particles, block shimmer, screen shake, hitstop.
   Hitstop freezes both fighters for a few frames on a clean hit; shake is
   small and only on heavy hits, so the picture stays readable. */

var Effects = (function () {
  var sparks = [];     // {x, y, color, life, maxLife, rays}
  var particles = [];  // {x, y, vx, vy, life, maxLife, color, r}
  var shimmers = [];   // {fighter, life}
  var shakeMag = 0;
  var hitstop = 0;
  // Seeded RNG for spark particles, so a staged render is reproducible.
  var rng = mulberry32(777);

  function spawnSpark(x, y, color, rays, life) {
    sparks.push({ x: x, y: y, color: color, life: life || 10, maxLife: 10, rays: rays || 12 });
    for (var i = 0; i < 18; i++) {
      var a = rng() * Math.PI * 2;
      var sp = 2 + rng() * 6;
      particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14 + Math.floor(rng() * 10), maxLife: 24, color: color, r: 2 + rng() * 2.5
      });
    }
  }

  function spawnBlockShimmer(fighter) {
    shimmers.push({ fighter: fighter, life: 14 });
  }

  function addShake(m) { shakeMag = Math.max(shakeMag, m); }
  function setHitstop(n) { hitstop = Math.max(hitstop, n); }
  function inHitstop() { return hitstop > 0; }

  function update() {
    if (hitstop > 0) hitstop--;
    shakeMag *= 0.82;
    if (shakeMag < 0.3) shakeMag = 0;
    for (var i = sparks.length - 1; i >= 0; i--) {
      sparks[i].life--;
      if (sparks[i].life <= 0) sparks.splice(i, 1);
    }
    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--;
      if (p.life <= 0) particles.splice(j, 1);
    }
    for (var k = shimmers.length - 1; k >= 0; k--) {
      shimmers[k].life--;
      if (shimmers[k].life <= 0) shimmers.splice(k, 1);
    }
  }

  // Offset the whole frame while shaking. Call before drawing the world.
  function applyShake(ctx) {
    if (shakeMag <= 0) return;
    var dx = (Math.random() - 0.5) * shakeMag;
    var dy = (Math.random() - 0.5) * shakeMag * 0.6;
    ctx.translate(dx, dy);
  }

  // '#rrggbb' -> 'rgba(r, g, b, a)' so a spark's halo can tint with its colour.
  function hexA(hex, a) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + a + ')';
  }

  function drawSparks(ctx) {
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var a = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      // wide glowing halo so the burst reads at contact-sheet scale
      var halo = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 85);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      halo.addColorStop(0.35, hexA(s.color, 0.6));
      halo.addColorStop(1, hexA(s.color, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 85, 0, Math.PI * 2);
      ctx.fill();
      // long bright rays — long even at birth, so a frozen frame still bursts
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (var r = 0; r < s.rays; r++) {
        var ang = (r / s.rays) * Math.PI * 2 + s.life * 0.15;
        var len = 40 + (1 - a) * 38;
        ctx.moveTo(s.x + Math.cos(ang) * 8, s.y + Math.sin(ang) * 8);
        ctx.lineTo(s.x + Math.cos(ang) * len, s.y + Math.sin(ang) * len);
      }
      ctx.stroke();
      // inner white star, shorter rays
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (var r2 = 0; r2 < s.rays; r2++) {
        var ang2 = (r2 / s.rays) * Math.PI * 2 + s.life * 0.15 + 0.3;
        var len2 = (40 + (1 - a) * 38) * 0.55;
        ctx.moveTo(s.x + Math.cos(ang2) * 6, s.y + Math.sin(ang2) * 6);
        ctx.lineTo(s.x + Math.cos(ang2) * len2, s.y + Math.sin(ang2) * len2);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 16 + (1 - a) * 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 8 + (1 - a) * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (var j = 0; j < particles.length; j++) {
      var p = particles[j];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Blue-white shield arc in front of a blocking fighter.
  function drawShimmers(ctx) {
    for (var i = 0; i < shimmers.length; i++) {
      var s = shimmers[i];
      var f = s.fighter;
      var a = s.life / 14;
      var cx = f.x + f.facing * (f.halfW + 6);
      var cy = f.y - f.height * 0.55;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.55 * a;
      ctx.strokeStyle = '#aee6ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, f.facing === 1 ? -Math.PI * 0.55 : Math.PI * 0.45, f.facing === 1 ? Math.PI * 0.55 : Math.PI * 1.55);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, f.facing === 1 ? -Math.PI * 0.5 : Math.PI * 0.5, f.facing === 1 ? Math.PI * 0.5 : Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  function clear() {
    sparks = []; particles = []; shimmers = [];
    shakeMag = 0; hitstop = 0;
  }

  return {
    spawnSpark: spawnSpark, spawnBlockShimmer: spawnBlockShimmer,
    addShake: addShake, setHitstop: setHitstop, inHitstop: inHitstop,
    update: update, applyShake: applyShake, drawSparks: drawSparks,
    drawShimmers: drawShimmers, clear: clear
  };
})();

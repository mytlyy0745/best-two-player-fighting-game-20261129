/* render.js — everything drawn on the canvas: the two fighters (drawn shapes,
   distinct silhouettes and colours), projectiles, the HUD (health bars, timer,
   round pips, banners) and the title / pause / winner screens. */

var Render = (function () {
  // Limbs get a dark outline first so each arm/leg reads as separate from
  // the torso instead of melting into one flat shape.
  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(24, 10, 8, 0.6)';
    ctx.lineWidth = w + 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function circle(ctx, x, y, r, color, stroke) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  function rrect(ctx, x, y, w, h, r, color, stroke) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // ---------- KARG: bulky ember-orange brawler, height 150 ----------
  function drawKarg(ctx, f, t) {
    var s = f.state, fr = f.frame;
    var bob = s === 'idle' ? Math.sin(t * 0.08 + f.player) * 2 : 0;
    var crouch = (s === 'block' || s === 'special') ? 22 : 0;
    var hipY = -78 + crouch;
    var walkSwing = s === 'walk' ? Math.sin(fr * 0.35) * 12 : 0;
    var lean = s === 'hit' ? -10 : (s === 'heavy' ? 10 : 0);
    var OUT = 'rgba(24, 10, 8, 0.55)';

    // legs (dark wraps + boots), far leg darker for depth
    limb(ctx, -8, hipY, -20 - walkSwing, 0, 20, '#5a2413');
    limb(ctx, 10, hipY, 18 + walkSwing, 0, 20, '#6e2c17');
    rrect(ctx, -30 - walkSwing, -8, 24, 10, 3, '#2c120a');
    rrect(ctx, 8 + walkSwing, -8, 24, 10, 3, '#2c120a');

    // torso: broad, ember-orange with a warm gradient + dark outline,
    // a darker chest plate and a shaded far side
    ctx.save();
    ctx.translate(lean, bob);
    var tg = ctx.createLinearGradient(-34, 0, 34, 0);
    tg.addColorStop(0, '#ff9a45');
    tg.addColorStop(0.55, '#ff7a2e');
    tg.addColorStop(1, '#d94f12');
    rrect(ctx, -34, -142, 68, 68, 12, tg, OUT);
    rrect(ctx, -26, -128, 52, 34, 8, '#c33d12');
    rrect(ctx, -26, -100, 52, 6, 3, 'rgba(122, 36, 8, 0.7)'); // pec shadow
    rrect(ctx, -34, -84, 68, 12, 4, '#7a2408'); // belt
    circle(ctx, 0, -78, 6, '#ffd23c');           // belt buckle
    // shoulder pads with a lit rim
    circle(ctx, -30, -134, 15, '#8a2a0e', OUT);
    circle(ctx, 30, -134, 15, '#a83a14', OUT);
    ctx.fillStyle = 'rgba(255, 190, 120, 0.55)';
    ctx.beginPath(); ctx.arc(26, -140, 6, 0, Math.PI * 2); ctx.fill();
    // head + headband + face: angry white eye, slanted brow, shouting mouth
    circle(ctx, 4, -156, 17, '#e8a06a', OUT);
    ctx.fillStyle = 'rgba(255, 210, 160, 0.6)';
    ctx.beginPath(); ctx.arc(-2, -162, 6, 0, Math.PI * 2); ctx.fill(); // cheek light
    rrect(ctx, -13, -170, 36, 7, 3, '#d21f2b');
    ctx.fillStyle = '#d21f2b';
    ctx.fillRect(16, -164, 4, 18); // headband tail
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, -159, 9, 6);    // eye white
    ctx.fillStyle = '#1c0d08';
    ctx.fillRect(11, -159, 4, 6);   // pupil
    ctx.fillRect(5, -163, 12, 3);   // slanted angry brow
    ctx.fillStyle = '#5a1408';
    ctx.beginPath(); ctx.ellipse(13, -146, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); // open mouth
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, -149, 10, 2);   // teeth
    ctx.restore();

    // arms depend on the pose — fists outlined so they separate from the torso
    if (s === 'jab') {
      limb(ctx, 26, -128 + bob, 66, -116 + bob, 17, '#ff7a2e');
      circle(ctx, 68, -116 + bob, 12, '#d95b1e', OUT);
      limb(ctx, -26, -128 + bob, -30, -92, 16, '#e86a24');
      circle(ctx, -30, -90, 10, '#d95b1e', OUT);
    } else if (s === 'heavy') {
      if (fr < 12) {
        // wind-up: both fists hauled overhead, kept apart so they never cross
        var raise = (fr / 12) * 46;
        limb(ctx, 26, -128 + bob, 48, -128 - raise + bob, 18, '#ff7a2e');
        limb(ctx, -26, -128 + bob, -20, -128 - raise + bob, 18, '#e86a24');
        circle(ctx, 50, -130 - raise + bob, 14, '#d95b1e', OUT);
        circle(ctx, -22, -130 - raise + bob, 13, '#d95b1e', OUT);
      } else {
        // slam follow-through: lead fist crashing down-forward onto the foe,
        // rear fist pulled back to the hip — one clear diagonal, no tangle
        limb(ctx, 26, -128 + bob, 72, -56 + bob, 19, '#ff7a2e');
        limb(ctx, -26, -128 + bob, -52, -86 + bob, 18, '#e86a24');
        circle(ctx, 74, -54 + bob, 16, '#d95b1e', OUT);
        circle(ctx, -54, -84 + bob, 13, '#d95b1e', OUT);
      }
    } else if (s === 'special') {
      limb(ctx, 26, -128 + bob, 44, -14, 18, '#ff7a2e');
      circle(ctx, 46, -12, 13, '#d95b1e', OUT);
      limb(ctx, -26, -128 + bob, -34, -96, 16, '#e86a24');
      circle(ctx, -34, -94, 10, '#d95b1e', OUT);
    } else if (s === 'block') {
      limb(ctx, 26, -128 + bob, 36, -104 + bob, 17, '#ff7a2e');
      limb(ctx, -26, -128 + bob, 30, -88 + bob, 17, '#e86a24');
      circle(ctx, 37, -102 + bob, 11, '#d95b1e', OUT);
      circle(ctx, 31, -86 + bob, 11, '#d95b1e', OUT);
      guardArc(ctx, 44, -108);
    } else if (s === 'hit') {
      limb(ctx, 26, -128 + bob, 8, -96, 15, '#ff7a2e');
      limb(ctx, -26, -128 + bob, -44, -140, 15, '#e86a24');
      circle(ctx, 8, -94, 10, '#d95b1e', OUT);
      circle(ctx, -44, -142, 10, '#d95b1e', OUT);
    } else if (s === 'win') {
      limb(ctx, 26, -128 + bob, 44, -182 + bob, 17, '#ff7a2e');
      circle(ctx, 46, -184 + bob, 12, '#d95b1e', OUT);
      limb(ctx, -26, -128 + bob, -30, -92, 16, '#e86a24');
      circle(ctx, -30, -90, 10, '#d95b1e', OUT);
    } else {
      // idle / walk / jump: arms hang, swinging slightly
      var sw = s === 'walk' ? Math.sin(fr * 0.35) * 8 : Math.sin(t * 0.08) * 2;
      limb(ctx, 26, -128 + bob, 32 + sw, -88 + bob, 16, '#ff7a2e');
      limb(ctx, -26, -128 + bob, -32 - sw, -88 + bob, 16, '#e86a24');
      circle(ctx, 32 + sw, -86 + bob, 11, '#d95b1e', OUT);
      circle(ctx, -32 - sw, -86 + bob, 11, '#d95b1e', OUT);
    }
  }

  // ---------- VEX: lean teal striker, height 138 ----------
  function drawVex(ctx, f, t) {
    var s = f.state, fr = f.frame;
    var bob = s === 'idle' ? Math.sin(t * 0.09 + f.player * 2) * 2 : 0;
    var crouch = (s === 'block' || s === 'special') ? 18 : 0;
    var hipY = -70 + crouch;
    var walkSwing = s === 'walk' ? Math.sin(fr * 0.45) * 14 : 0;
    var scarfWave = Math.sin(t * 0.12 + f.player) * 6;
    var OUT = 'rgba(24, 10, 8, 0.55)';

    // scarf trailing behind
    ctx.strokeStyle = '#0f7a6e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -128 + bob);
    ctx.quadraticCurveTo(-34, -122 + scarfWave, -58, -112 + scarfWave * 1.4);
    ctx.stroke();

    // legs: long, slim, far leg darker
    limb(ctx, -4, hipY, -12 - walkSwing, 0, 11, '#0e4f47');
    limb(ctx, 6, hipY, 14 + walkSwing, 0, 11, '#115e54');
    rrect(ctx, -20 - walkSwing, -7, 18, 8, 3, '#e8f6f2');
    rrect(ctx, 6 + walkSwing, -7, 18, 8, 3, '#e8f6f2');

    // torso: narrow teal with a gradient + dark outline, dark sash
    ctx.save();
    ctx.translate(s === 'hit' ? -8 : 0, bob);
    var tg = ctx.createLinearGradient(-20, 0, 20, 0);
    tg.addColorStop(0, '#46e6cf');
    tg.addColorStop(0.55, '#2fd8c0');
    tg.addColorStop(1, '#1fae9c');
    rrect(ctx, -20, -128, 40, 60, 10, tg, OUT);
    rrect(ctx, -20, -96, 40, 10, 4, '#0f6a5e');
    rrect(ctx, -14, -118, 28, 16, 6, '#0f7a6e');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(-18, -126, 4, 56); // lit edge
    // head + spiky hair + headband + face: bright eye, brow, grin
    circle(ctx, 4, -140, 14, '#f2c9a0', OUT);
    ctx.fillStyle = '#0b3d38';
    ctx.beginPath();
    ctx.moveTo(-10, -142); ctx.lineTo(-2, -158); ctx.lineTo(6, -154);
    ctx.lineTo(12, -160); ctx.lineTo(18, -146); ctx.lineTo(16, -136);
    ctx.lineTo(-8, -136); ctx.closePath(); ctx.fill();
    rrect(ctx, -10, -148, 30, 5, 2, '#ffd23c');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(9, -141, 4.5, 3.5, 0, 0, Math.PI * 2); ctx.fill(); // eye white
    ctx.fillStyle = '#1c0d08';
    ctx.beginPath(); ctx.arc(10, -141, 2, 0, Math.PI * 2); ctx.fill(); // pupil
    ctx.fillRect(5, -146, 9, 2); // determined brow
    ctx.strokeStyle = '#7a3a20';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(10, -133, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); // grin
    ctx.restore();

    if (s === 'jab') {
      limb(ctx, 16, -118 + bob, 58, -108 + bob, 11, '#2fd8c0');
      circle(ctx, 60, -108 + bob, 9, '#e8f6f2', OUT);
      limb(ctx, -16, -118 + bob, -20, -88, 10, '#25b3a0');
      circle(ctx, -20, -86, 8, '#e8f6f2', OUT);
    } else if (s === 'heavy') {
      // spinning kick: one leg stretched out, body leaning back
      limb(ctx, 6, hipY, 78, -58, 12, '#115e54');
      rrect(ctx, 70, -64, 18, 8, 3, '#e8f6f2');
      limb(ctx, -4, hipY, -16, 0, 11, '#0e4f47');
      limb(ctx, 16, -118 + bob, 34, -96, 10, '#2fd8c0');
      limb(ctx, -16, -118 + bob, -30, -100, 10, '#25b3a0');
    } else if (s === 'special') {
      limb(ctx, 16, -118 + bob, 52, -112 + bob, 11, '#2fd8c0');
      circle(ctx, 54, -112 + bob, 9, '#e8f6f2', OUT);
      circle(ctx, 58, -112 + bob, 12, 'rgba(111,245,224,0.5)');
      limb(ctx, -16, -118 + bob, -22, -88, 10, '#25b3a0');
    } else if (s === 'block') {
      limb(ctx, 16, -118 + bob, 26, -98 + bob, 11, '#2fd8c0');
      limb(ctx, -16, -118 + bob, 22, -84 + bob, 11, '#25b3a0');
      circle(ctx, 27, -96 + bob, 8, '#e8f6f2', OUT);
      circle(ctx, 23, -82 + bob, 8, '#e8f6f2', OUT);
      guardArc(ctx, 34, -100);
    } else if (s === 'hit') {
      limb(ctx, 16, -118 + bob, -2, -92, 10, '#2fd8c0');
      limb(ctx, -16, -118 + bob, -34, -130, 10, '#25b3a0');
    } else if (s === 'win') {
      limb(ctx, 16, -118 + bob, 32, -168 + bob, 11, '#2fd8c0');
      circle(ctx, 34, -170 + bob, 9, '#e8f6f2', OUT);
      limb(ctx, -16, -118 + bob, -22, -88, 10, '#25b3a0');
    } else {
      var sw = s === 'walk' ? Math.sin(fr * 0.45) * 7 : Math.sin(t * 0.09) * 2;
      limb(ctx, 16, -118 + bob, 22 + sw, -86 + bob, 10, '#2fd8c0');
      limb(ctx, -16, -118 + bob, -22 - sw, -86 + bob, 10, '#25b3a0');
      circle(ctx, 22 + sw, -84 + bob, 8, '#e8f6f2', OUT);
      circle(ctx, -22 - sw, -84 + bob, 8, '#e8f6f2', OUT);
    }
  }

  // Faint guard arc in front of a blocking fighter, so the block reads
  // even before a hit lands on it.
  function guardArc(ctx, cx, cy) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#aee6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // Fighters render ~25% larger than v1 (1.625 vs 1.3) so they read on the
  // contact sheet. Title/winner poses pass their own smaller scale so the
  // big text on those screens keeps its v1 framing.
  function drawFighter(ctx, f, t, scale) {
    if (f.state === 'ko') {
      // lying flat on the rooftop
      ctx.save();
      ctx.translate(f.x, f.y - 12);
      ctx.scale(f.facing, 1);
      ctx.rotate(0.06);
      if (f.name === 'KARG') {
        rrect(ctx, -70, -26, 120, 26, 10, '#ff7a2e');
        circle(ctx, 58, -14, 16, '#e8a06a');
        rrect(ctx, 42, -28, 34, 6, 3, '#d21f2b');
        limb(ctx, -70, -14, -96, -4, 16, '#5a2413');
        limb(ctx, -60, -12, -88, 6, 16, '#6e2c17');
      } else {
        rrect(ctx, -64, -20, 108, 20, 9, '#2fd8c0');
        circle(ctx, 52, -11, 13, '#f2c9a0');
        limb(ctx, -64, -10, -88, -2, 10, '#0e4f47');
        limb(ctx, -56, -10, -82, 8, 10, '#115e54');
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    ctx.scale(scale || 1.625, scale || 1.625);
    if (f.state === 'hit') ctx.rotate(-0.15); // recoil lean, away from the blow
    // soft shadow on the rooftop
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, f.halfW + 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (f.name === 'KARG') drawKarg(ctx, f, t);
    else drawVex(ctx, f, t);
    ctx.restore();
  }

  function drawProjectile(ctx, p) {
    if (p.kind === 'bolt') {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#6ff5e0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x - p.dir * 46, p.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      var g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 20);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#6ff5e0');
      g.addColorStop(1, 'rgba(111,245,224,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // shockwave: orange ground ripple + flying debris
      ctx.save();
      ctx.strokeStyle = '#ff9a3c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, GROUND_Y, 26 + (p.age % 8), Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(p.x, GROUND_Y - 10, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, GROUND_Y - 10, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---------- HUD ----------
  function healthBar(ctx, x, y, w, hp, color, alignRight) {
    ctx.fillStyle = 'rgba(10, 6, 12, 0.85)';
    ctx.fillRect(x - 2, y - 2, w + 4, 28);
    ctx.fillStyle = '#3a1620';
    ctx.fillRect(x, y, w, 24);
    var fillW = Math.max(0, (w * hp) / 100);
    var grad = ctx.createLinearGradient(x, y, x, y + 24);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#7a1e08');
    ctx.fillStyle = hp <= 25 ? '#e33' : grad;
    if (alignRight) ctx.fillRect(x + w - fillW, y, fillW, 24);
    else ctx.fillRect(x, y, fillW, 24);
    // damage ticks
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (var i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i, y, 1, 24);
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, w + 4, 28);
  }

  function drawHUD(ctx, game) {
    var p1 = game.p1, p2 = game.p2;
    ctx.textBaseline = 'alphabetic';
    // names + pips
    ctx.font = 'bold 21px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.textAlign = 'left';
    ctx.fillText('KARG  ·  P1', 24, 34);
    ctx.fillStyle = '#5ff2d6';
    ctx.textAlign = 'right';
    ctx.fillText('VEX  ·  P2', 1256, 34);
    // round-win pips under the names
    for (var i = 0; i < 2; i++) {
      ctx.fillStyle = i < p1.wins ? '#ffb347' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(150 + i * 24, 27, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < p2.wins ? '#5ff2d6' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(1130 - i * 24, 27, 8, 0, Math.PI * 2); ctx.fill();
    }
    // health bars
    healthBar(ctx, 24, 44, 500, p1.hp, '#ff7a2e', false);
    healthBar(ctx, 756, 44, 500, p2.hp, '#2fd8c0', true);
    // hp numbers
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(Math.ceil(p1.hp) + '', 30, 61);
    ctx.textAlign = 'right';
    ctx.fillText(Math.ceil(p2.hp) + '', 1250, 61);
    // timer in the middle
    ctx.fillStyle = 'rgba(10, 6, 12, 0.9)';
    ctx.beginPath(); ctx.arc(640, 56, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, 56, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = game.timer <= 10 ? '#ff5a4e' : '#ffffff';
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 66);
    // round label under the timer
    ctx.fillStyle = '#e8d9c8';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('ROUND ' + game.round, 640, 100);
    // fight-screen controls legend, small, bottom corners
    ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(232, 217, 200, 0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special', 24, 468);
    ctx.textAlign = 'right';
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; special', 1256, 468);
  }

  function bigText(ctx, text, y, size, color, outline) {
    ctx.font = 'bold ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = outline || 'rgba(20, 8, 16, 0.9)';
    ctx.strokeText(text, 640, y);
    ctx.fillStyle = color;
    ctx.fillText(text, 640, y);
  }

  function button(ctx, rect, label, hover) {
    ctx.fillStyle = hover ? '#ff8a3c' : '#e86a24';
    rrect(ctx, rect.x, rect.y, rect.w, rect.h, 10, hover ? '#ff8a3c' : '#e86a24');
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 35);
  }

  function drawTitle(ctx, game, t) {
    Arena.draw(ctx, t);
    // fighters posed on the rooftop
    var pose1 = { name: 'KARG', x: 380, y: GROUND_Y, facing: 1, halfW: 34, height: 150, state: 'idle', frame: 0, player: 1 };
    var pose2 = { name: 'VEX', x: 900, y: GROUND_Y, facing: -1, halfW: 26, height: 138, state: 'idle', frame: 0, player: 2 };
    drawFighter(ctx, pose1, t, 1.3);
    drawFighter(ctx, pose2, t, 1.3);
    ctx.fillStyle = 'rgba(16, 8, 20, 0.45)';
    ctx.fillRect(0, 0, 1280, 480);
    // title with ember gradient
    var grad = ctx.createLinearGradient(0, 90, 0, 180);
    grad.addColorStop(0, '#ffd23c');
    grad.addColorStop(0.5, '#ff7a2e');
    grad.addColorStop(1, '#e33d12');
    ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20, 8, 16, 0.95)';
    ctx.strokeText('CINDER CLASH', 640, 168);
    ctx.fillStyle = grad;
    ctx.fillText('CINDER CLASH', 640, 168);
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#e8d9c8';
    ctx.fillText('KARG  vs  VEX  —  a two-player ember-rooftop duel', 640, 205);
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('BEST OF 3  ·  60-SECOND ROUNDS  ·  FIRST TO 2 ROUND WINS', 640, 235);
    button(ctx, game.startBtn, 'START FIGHT', Input.hoverIn(game.startBtn));
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#d8c8d8';
    ctx.textAlign = 'center';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G heavy · H special', 640, 402);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; (semicolon) special', 640, 426);
    ctx.fillText('Press Enter or click START  ·  Esc pauses  ·  Mouse: title / pause / winner buttons', 640, 450);
    if (Math.floor(t / 30) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('— press ENTER —', 640, 372);
    }
  }

  function drawWinner(ctx, game, t) {
    ctx.fillStyle = 'rgba(16, 8, 20, 0.72)';
    ctx.fillRect(0, 0, 1280, 480);
    var winner = game.winner === 1 ? game.p1 : game.p2;
    var pose = { name: winner.name, x: 250, y: GROUND_Y, facing: 1, halfW: winner.halfW, height: winner.height, state: 'win', frame: 0, player: winner.player };
    ctx.save();
    ctx.translate(250, GROUND_Y);
    ctx.scale(1.5, 1.5);
    ctx.translate(-250, -GROUND_Y);
    drawFighter(ctx, pose, t, 1.3);
    ctx.restore();
    bigText(ctx, winner.name + ' WINS', 180, 84, winner.name === 'KARG' ? '#ff7a2e' : '#2fd8c0');
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#e8d9c8';
    ctx.textAlign = 'center';
    ctx.fillText('Rounds  ' + game.p1.wins + '  –  ' + game.p2.wins, 640, 240);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('KARG ' + game.p1.wins + ' wins   ·   VEX ' + game.p2.wins + ' wins', 640, 278);
    button(ctx, game.rematchBtn, 'REMATCH', Input.hoverIn(game.rematchBtn));
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#b9a3c4';
    ctx.fillText('Press Enter or click REMATCH to fight again', 640, 448);
  }

  function drawPause(ctx, game) {
    ctx.fillStyle = 'rgba(16, 8, 20, 0.7)';
    ctx.fillRect(0, 0, 1280, 480);
    bigText(ctx, 'PAUSED', 170, 64, '#ffd23c');
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#e8d9c8';
    ctx.textAlign = 'center';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G heavy · H special', 640, 240);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; special', 640, 272);
    ctx.fillText('Block (hold S / ↓) cuts damage to a chip and shows a shield shimmer.', 640, 310);
    button(ctx, game.resumeBtn, 'RESUME', Input.hoverIn(game.resumeBtn));
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#b9a3c4';
    ctx.fillText('Esc / P resumes  ·  Enter restarts the match', 640, 448);
  }

  return {
    drawFighter: drawFighter, drawProjectile: drawProjectile,
    drawHUD: drawHUD, bigText: bigText, button: button,
    drawTitle: drawTitle, drawWinner: drawWinner, drawPause: drawPause
  };
})();

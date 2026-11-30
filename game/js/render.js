/* render.js — everything drawn on the canvas: the two fighters (drawn shapes,
   distinct silhouettes and colours), projectiles, the HUD (health bars, timer,
   round pips, banners) and the title / pause / winner screens. */

var Render = (function () {
  // Limbs get a dark outline first so each arm/leg reads as separate from
  // the torso instead of melting into one flat shape.
  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20, 8, 6, 0.8)';
    ctx.lineWidth = w + 6;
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
  // One solid tapered limb along a bent path: the dark outline is a single
  // polyline stroke with round joins, so the elbow/knee bend is one
  // continuous shape — no joint disc, no background showing through the
  // bend. The colour pass tapers (upper segment full width, forearm/shin
  // slightly narrower); the round caps overlap at the joint, so the two
  // widths meet with no seam and no gap.
  function limbPath(ctx, x1, y1, jx, jy, x2, y2, w, color) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20, 8, 6, 0.8)';
    ctx.lineWidth = w + 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(jx, jy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(jx, jy);
    ctx.stroke();
    ctx.lineWidth = Math.max(6, w - 2);
    ctx.beginPath();
    ctx.moveTo(jx, jy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // Solid joint disc in the fighter's own colours: covers a shoulder/hip
  // root so no background shows through where a limb meets the body. No
  // outline ring of its own — a ring would read as another joint circle;
  // the limb's own outline and the fighter's silhouette rim edge it.
  function jointDisc(ctx, x, y, r, color) {
    circle(ctx, x, y, r, color, null);
  }
  // Glove: shaded fist with a knuckle highlight and a dark rim.
  function glove(ctx, x, y, r, color) {
    circle(ctx, x, y, r, color, 'rgba(20, 8, 6, 0.85)');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  // Boot: rounded foot with a toe cap and a dark sole stripe.
  function boot(ctx, x, y, w, h, color, toe) {
    rrect(ctx, x, y, w, h, 4, color, 'rgba(20, 8, 6, 0.8)');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
    ctx.fillStyle = toe;
    ctx.beginPath();
    ctx.arc(x + w - 3, y + h / 2, h / 2 - 1, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
  }
  // Boot pointing left (for the KO pose): rounded foot with a toe cap on
  // the left end and a dark sole stripe.
  function bootL(ctx, x, y, w, h, color, toe) {
    rrect(ctx, x, y, w, h, 4, color, 'rgba(20, 8, 6, 0.8)');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x + 1, y + h - 4, w - 2, 3);
    ctx.fillStyle = toe;
    ctx.beginPath();
    ctx.arc(x + 3, y + h / 2, h / 2 - 1, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
  }
  // Little four-point dizzy star (for the KO pose).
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
    var OUT = 'rgba(20, 8, 6, 0.85)';

    // legs: one solid tapered shape per leg (thigh into shin, no joint
    // disc), far leg darker for depth; solid hip discs bridge the legs
    // into the torso so no background shows at the hip
    limbPath(ctx, -8, hipY, -16, hipY / 2, -20 - walkSwing, -8, 19, '#5a2413');
    limbPath(ctx, 10, hipY, 16, hipY / 2, 18 + walkSwing, -8, 19, '#6e2c17');
    jointDisc(ctx, -8, hipY, 13, '#5a2413');
    jointDisc(ctx, 10, hipY, 13, '#6e2c17');
    boot(ctx, -32 - walkSwing, -10, 26, 11, '#2c120a', '#4a2010');
    boot(ctx, 6 + walkSwing, -10, 26, 11, '#2c120a', '#4a2010');

    // torso: broad, ember-orange with a warm gradient + dark outline,
    // a darker chest plate, a shaded far side, a diagonal sash and a belt
    ctx.save();
    // the whole upper body crouches with the legs (block/special), so the
    // torso never floats above the hips
    ctx.translate(lean, bob + crouch);
    var tg = ctx.createLinearGradient(-34, 0, 34, 0);
    tg.addColorStop(0, '#ff9a45');
    tg.addColorStop(0.55, '#ff7a2e');
    tg.addColorStop(1, '#d94f12');
    rrect(ctx, -34, -142, 68, 68, 12, tg, OUT);
    rrect(ctx, -26, -128, 52, 34, 8, '#c33d12');
    rrect(ctx, -26, -100, 52, 6, 3, 'rgba(122, 36, 8, 0.7)'); // pec shadow
    // diagonal sash, right shoulder to left hip, with a gold edge
    ctx.save();
    ctx.translate(0, -108);
    ctx.rotate(0.55);
    rrect(ctx, -9, -42, 18, 84, 6, '#8a1f0e', 'rgba(255, 210, 60, 0.7)');
    ctx.restore();
    rrect(ctx, -34, -84, 68, 12, 4, '#7a2408'); // belt
    // hips: a solid piece below the belt that overlaps the leg tops, so the
    // torso and legs are one connected body even in a deep crouch. No
    // outline of its own, so it reads as the body, not a separate box.
    rrect(ctx, -28, -78, 56, 18, 6, '#7a2408');
    circle(ctx, 0, -78, 6, '#ffd23c');           // belt buckle
    // shoulder pads with a lit rim
    circle(ctx, -30, -134, 15, '#8a2a0e', OUT);
    circle(ctx, 30, -134, 15, '#a83a14', OUT);
    ctx.fillStyle = 'rgba(255, 190, 120, 0.55)';
    ctx.beginPath(); ctx.arc(26, -140, 6, 0, Math.PI * 2); ctx.fill();
    // head + headband + face: TWO eyes with pupils, slanted angry brows,
    // shouting mouth — reads as a face, not a glitchy single pixel
    circle(ctx, 4, -156, 17, '#e8a06a', OUT);
    ctx.fillStyle = 'rgba(255, 210, 160, 0.6)';
    ctx.beginPath(); ctx.arc(-2, -162, 6, 0, Math.PI * 2); ctx.fill(); // cheek light
    rrect(ctx, -13, -170, 36, 7, 3, '#d21f2b');
    ctx.fillStyle = '#d21f2b';
    ctx.fillRect(16, -164, 4, 18); // headband tail
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -161, 8, 6);   // left eye white
    ctx.fillRect(7, -161, 8, 6);    // right eye white
    ctx.fillStyle = '#1c0d08';
    ctx.fillRect(-1, -161, 4, 6);   // left pupil
    ctx.fillRect(10, -161, 4, 6);   // right pupil
    // angry brows, slanting down toward the nose, with a clear gap
    // between them so they read as two brows, not one bar
    ctx.strokeStyle = '#1c0d08';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -166); ctx.lineTo(1, -164); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -164); ctx.lineTo(15, -166); ctx.stroke();
    ctx.fillStyle = '#5a1408';
    ctx.beginPath(); ctx.ellipse(6, -146, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); // open mouth
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -149, 10, 2);   // teeth
    ctx.restore();

    // arms depend on the pose — single solid tapered arms with shaded
    // gloves, so the fists separate from the torso. The arms ride the same
    // lean + crouch as the torso, so the shoulders never detach from it.
    ctx.save();
    ctx.translate(lean, crouch);
    if (s === 'jab') {
      limbPath(ctx, 26, -128 + bob, 48, -124 + bob, 66, -116 + bob, 16, '#ff7a2e');
      glove(ctx, 68, -116 + bob, 12, '#d95b1e');
      limbPath(ctx, -26, -128 + bob, -30, -108 + bob, -30, -92, 15, '#e86a24');
      glove(ctx, -30, -90, 10, '#d95b1e');
    } else if (s === 'heavy') {
      if (fr < 12) {
        // wind-up: both fists hauled overhead, kept apart so they never cross
        var raise = (fr / 12) * 46;
        limbPath(ctx, 26, -128 + bob, 40, -128 - raise * 0.6 + bob, 48, -128 - raise + bob, 17, '#ff7a2e');
        limbPath(ctx, -26, -128 + bob, -22, -128 - raise * 0.6 + bob, -20, -128 - raise + bob, 17, '#e86a24');
        glove(ctx, 50, -130 - raise + bob, 14, '#d95b1e');
        glove(ctx, -22, -130 - raise + bob, 13, '#d95b1e');
      } else {
        // slam follow-through: lead fist crashing down-forward onto the foe,
        // rear fist pulled back to the hip — one clear diagonal, no tangle
        limbPath(ctx, 26, -128 + bob, 52, -96 + bob, 72, -56 + bob, 18, '#ff7a2e');
        limbPath(ctx, -26, -128 + bob, -42, -104 + bob, -52, -86 + bob, 17, '#e86a24');
        glove(ctx, 74, -54 + bob, 16, '#d95b1e');
        glove(ctx, -54, -84 + bob, 13, '#d95b1e');
      }
    } else if (s === 'special') {
      limbPath(ctx, 26, -128 + bob, 38, -70, 44, -30, 17, '#ff7a2e');
      glove(ctx, 46, -28, 13, '#d95b1e');
      limbPath(ctx, -26, -128 + bob, -32, -110, -34, -96, 15, '#e86a24');
      glove(ctx, -34, -94, 10, '#d95b1e');
    } else if (s === 'block') {
      limbPath(ctx, 26, -128 + bob, 32, -116 + bob, 36, -104 + bob, 16, '#ff7a2e');
      limbPath(ctx, -26, -128 + bob, 28, -104 + bob, 30, -88 + bob, 16, '#e86a24');
      glove(ctx, 37, -102 + bob, 11, '#d95b1e');
      glove(ctx, 31, -86 + bob, 11, '#d95b1e');
      guardArc(ctx, 44, -108);
    } else if (s === 'hit') {
      limbPath(ctx, 26, -128 + bob, 16, -110, 8, -96, 14, '#ff7a2e');
      limbPath(ctx, -26, -128 + bob, -38, -136, -44, -140, 14, '#e86a24');
      glove(ctx, 8, -94, 10, '#d95b1e');
      glove(ctx, -44, -142, 10, '#d95b1e');
    } else if (s === 'win') {
      limbPath(ctx, 26, -128 + bob, 38, -158 + bob, 44, -182 + bob, 16, '#ff7a2e');
      glove(ctx, 46, -184 + bob, 12, '#d95b1e');
      limbPath(ctx, -26, -128 + bob, -30, -108 + bob, -30, -92, 15, '#e86a24');
      glove(ctx, -30, -90, 10, '#d95b1e');
    } else {
      // idle / walk / jump: arms hang, swinging slightly
      var sw = s === 'walk' ? Math.sin(fr * 0.35) * 8 : Math.sin(t * 0.08) * 2;
      limbPath(ctx, 26, -128 + bob, 30, -106 + bob, 32 + sw, -88 + bob, 15, '#ff7a2e');
      limbPath(ctx, -26, -128 + bob, -30, -106 + bob, -32 - sw, -88 + bob, 15, '#e86a24');
      glove(ctx, 32 + sw, -86 + bob, 11, '#d95b1e');
      glove(ctx, -32 - sw, -86 + bob, 11, '#d95b1e');
    }
    ctx.restore();
  }

  // ---------- VEX: lean teal striker, height 138 ----------
  function drawVex(ctx, f, t) {
    var s = f.state, fr = f.frame;
    var bob = s === 'idle' ? Math.sin(t * 0.09 + f.player * 2) * 2 : 0;
    var crouch = (s === 'block' || s === 'special') ? 18 : 0;
    var hipY = -70 + crouch;
    var walkSwing = s === 'walk' ? Math.sin(fr * 0.45) * 14 : 0;
    var scarfWave = Math.sin(t * 0.12 + f.player) * 6;
    var OUT = 'rgba(20, 8, 6, 0.85)';

    // scarf trailing behind (rides the crouch with the head)
    ctx.strokeStyle = '#0f7a6e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -128 + bob + crouch);
    ctx.quadraticCurveTo(-34, -122 + scarfWave + crouch, -58, -112 + scarfWave * 1.4 + crouch);
    ctx.stroke();

    // legs: long, slim, one solid tapered shape per leg (no joint disc),
    // far leg darker; solid hip discs bridge the legs into the torso
    limbPath(ctx, -4, hipY, -8, hipY / 2, -12 - walkSwing, -6, 10, '#0e4f47');
    limbPath(ctx, 6, hipY, 10, hipY / 2, 14 + walkSwing, -6, 10, '#115e54');
    jointDisc(ctx, -4, hipY, 8, '#0e4f47');
    jointDisc(ctx, 6, hipY, 8, '#115e54');
    boot(ctx, -22 - walkSwing, -9, 20, 9, '#e8f6f2', '#9fd8cc');
    boot(ctx, 4 + walkSwing, -9, 20, 9, '#e8f6f2', '#9fd8cc');

    // torso: narrow teal with a gradient + dark outline, dark sash with a
    // knot and hanging tail
    ctx.save();
    // the whole upper body crouches with the legs (block/special), so the
    // torso never floats above the hips
    ctx.translate(s === 'hit' ? -8 : 0, bob + crouch);
    var tg = ctx.createLinearGradient(-20, 0, 20, 0);
    tg.addColorStop(0, '#46e6cf');
    tg.addColorStop(0.55, '#2fd8c0');
    tg.addColorStop(1, '#1fae9c');
    rrect(ctx, -20, -128, 40, 60, 10, tg, OUT);
    rrect(ctx, -20, -96, 40, 10, 4, '#0f6a5e');
    circle(ctx, -18, -91, 5, '#0f6a5e', OUT); // sash knot
    ctx.fillStyle = '#0f6a5e';
    ctx.fillRect(-21, -88, 6, 12);             // sash tail
    rrect(ctx, -14, -118, 28, 16, 6, '#0f7a6e');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(-18, -126, 4, 56); // lit edge
    // waist: a solid piece below the sash that overlaps the leg tops, so
    // the torso and legs are one connected body even in a deep crouch. No
    // outline of its own, so it reads as the body, not a separate box.
    rrect(ctx, -16, -74, 32, 22, 7, '#159a8a');
    // head + spiky hair + headband + face: TWO bright eyes with pupils,
    // determined brows, grin — reads as a face at screenshot scale
    circle(ctx, 4, -140, 14, '#f2c9a0', OUT);
    ctx.fillStyle = '#0b3d38';
    ctx.beginPath();
    ctx.moveTo(-10, -142); ctx.lineTo(-2, -158); ctx.lineTo(6, -154);
    ctx.lineTo(12, -160); ctx.lineTo(18, -146); ctx.lineTo(16, -136);
    ctx.lineTo(-8, -136); ctx.closePath(); ctx.fill();
    rrect(ctx, -10, -148, 30, 5, 2, '#ffd23c');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-1, -141, 3.5, 3, 0, 0, Math.PI * 2); ctx.fill(); // left eye white
    ctx.beginPath(); ctx.ellipse(9, -141, 3.5, 3, 0, 0, Math.PI * 2); ctx.fill();  // right eye white
    ctx.fillStyle = '#1c0d08';
    ctx.beginPath(); ctx.arc(0, -141, 1.8, 0, Math.PI * 2); ctx.fill();  // left pupil
    ctx.beginPath(); ctx.arc(10, -141, 1.8, 0, Math.PI * 2); ctx.fill(); // right pupil
    ctx.strokeStyle = '#1c0d08';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -147); ctx.lineTo(2, -146); ctx.stroke(); // left brow
    ctx.beginPath(); ctx.moveTo(6, -146); ctx.lineTo(12, -147); ctx.stroke(); // right brow
    ctx.strokeStyle = '#7a3a20';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(5, -133, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); // grin
    ctx.restore();

    // arms: single solid tapered arms; solid shoulder discs cover the
    // roots so no background shows where the arms meet the torso. The arms
    // ride the same lean + crouch as the torso.
    ctx.save();
    ctx.translate(s === 'hit' ? -8 : 0, crouch);
    jointDisc(ctx, 16, -118 + bob, 11, '#2fd8c0');
    jointDisc(ctx, -16, -118 + bob, 11, '#25b3a0');
    if (s === 'jab') {
      limbPath(ctx, 16, -118 + bob, 40, -112 + bob, 58, -108 + bob, 10, '#2fd8c0');
      glove(ctx, 60, -108 + bob, 9, '#e8f6f2');
      limbPath(ctx, -16, -118 + bob, -19, -102, -20, -88, 9, '#25b3a0');
      glove(ctx, -20, -86, 8, '#e8f6f2');
    } else if (s === 'heavy') {
      // spinning kick: one leg stretched out (thigh + shin + boot), body
      // leaning back
      limbPath(ctx, 6, hipY, 44, -70, 78, -58, 11, '#115e54');
      boot(ctx, 70, -64, 20, 9, '#e8f6f2', '#9fd8cc');
      limbPath(ctx, -4, hipY, -10, hipY / 2, -16, -6, 10, '#0e4f47');
      boot(ctx, -26, -9, 20, 9, '#e8f6f2', '#9fd8cc');
      limbPath(ctx, 16, -118 + bob, 26, -106, 34, -96, 9, '#2fd8c0');
      limbPath(ctx, -16, -118 + bob, -24, -108, -30, -100, 9, '#25b3a0');
    } else if (s === 'special') {
      limbPath(ctx, 16, -118 + bob, 36, -114 + bob, 52, -112 + bob, 10, '#2fd8c0');
      glove(ctx, 54, -112 + bob, 9, '#e8f6f2');
      circle(ctx, 58, -112 + bob, 12, 'rgba(111,245,224,0.5)');
      limbPath(ctx, -16, -118 + bob, -20, -102, -22, -88, 9, '#25b3a0');
    } else if (s === 'block') {
      limbPath(ctx, 16, -118 + bob, 22, -106 + bob, 26, -98 + bob, 10, '#2fd8c0');
      limbPath(ctx, -16, -118 + bob, 20, -96 + bob, 22, -84 + bob, 10, '#25b3a0');
      glove(ctx, 27, -96 + bob, 8, '#e8f6f2');
      glove(ctx, 23, -82 + bob, 8, '#e8f6f2');
      guardArc(ctx, 34, -100);
    } else if (s === 'hit') {
      limbPath(ctx, 16, -118 + bob, 6, -104, -2, -92, 9, '#2fd8c0');
      limbPath(ctx, -16, -118 + bob, -26, -126, -34, -130, 9, '#25b3a0');
    } else if (s === 'win') {
      limbPath(ctx, 16, -118 + bob, 26, -146 + bob, 32, -168 + bob, 10, '#2fd8c0');
      glove(ctx, 34, -170 + bob, 9, '#e8f6f2');
      limbPath(ctx, -16, -118 + bob, -20, -102, -22, -88, 9, '#25b3a0');
    } else {
      var sw = s === 'walk' ? Math.sin(fr * 0.45) * 7 : Math.sin(t * 0.09) * 2;
      limbPath(ctx, 16, -118 + bob, 20, -100 + bob, 22 + sw, -86 + bob, 9, '#2fd8c0');
      limbPath(ctx, -16, -118 + bob, -20, -100 + bob, -22 - sw, -86 + bob, 9, '#25b3a0');
      glove(ctx, 22 + sw, -84 + bob, 8, '#e8f6f2');
      glove(ctx, -22 - sw, -84 + bob, 8, '#e8f6f2');
    }
    ctx.restore();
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
  // Offscreen canvases for the fighter silhouette outline: the body is
  // rendered once to _off, then _sil is filled dark wherever _off has any
  // alpha, and both are drawn to the main canvas — the silhouette drawn
  // ~4% larger, so a dark rim surrounds the whole fighter and two bodies
  // at close range never merge into one blob.
  var _off = null, _sil = null;
  function drawFighter(ctx, f, t, scale) {
    if (f.state === 'ko') {
      // Lying flat on the rooftop: a recognisable fallen body, not a thin
      // line — a broad shaded torso, a head with headband and knocked-out
      // X eyes, one arm flung up with a glove, legs bent with boots on,
      // and a few dizzy stars by the head. The winner screen draws this
      // above its dim at ~1.4x, so the KO body honours the scale argument
      // (the standing poses already do) and the eyes/stars are oversized
      // and high-contrast to read at thumbnail size.
      ctx.save();
      ctx.translate(f.x, f.y - 12);
      ctx.scale(scale || 1, scale || 1);
      ctx.scale(f.facing, 1);
      ctx.rotate(0.06);
      var KO_OUT = 'rgba(20, 8, 6, 0.85)';
      // bright X eye: thick white X over a dark under-stroke, so the
      // knocked-out eyes read even on the dark rooftop
      var xEye = function (x, y, s) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(20, 8, 6, 0.9)';
        ctx.lineWidth = s + 2;
        ctx.beginPath();
        ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
        ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(3, s - 1);
        ctx.beginPath();
        ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
        ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
        ctx.stroke();
      };
      // big dizzy star with a dark rim, sized to survive thumbnail scale
      var dizzyStar = function (x, y, r) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        for (var i = 0; i < 10; i++) {
          var rr = i % 2 === 0 ? r : r * 0.45;
          var a = -Math.PI / 2 + i * Math.PI / 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fillStyle = '#ffd23c';
        ctx.fill();
        ctx.strokeStyle = KO_OUT;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      };
      if (f.name === 'KARG') {
        // legs first (behind the torso): bent at the knee, boots pointing left
        limbPath(ctx, -64, -14, -88, -6, -100, 4, 17, '#5a2413');
        limbPath(ctx, -58, -10, -82, 2, -96, 12, 17, '#6e2c17');
        bootL(ctx, -122, -2, 24, 12, '#2c120a', '#4a2010');
        bootL(ctx, -116, 8, 24, 12, '#2c120a', '#4a2010');
        // torso: broad, shaded, belt across the bottom edge
        rrect(ctx, -70, -34, 126, 36, 12, '#ff7a2e', KO_OUT);
        rrect(ctx, -62, -28, 110, 12, 5, '#c33d12');
        rrect(ctx, -70, -6, 126, 8, 4, '#7a2408');
        circle(ctx, -4, -2, 5, '#ffd23c');
        // head with headband and X eyes
        circle(ctx, 62, -16, 17, '#e8a06a', KO_OUT);
        rrect(ctx, 46, -30, 34, 7, 3, '#d21f2b');
        xEye(58, -18, 6);
        xEye(70, -18, 6);
        // one arm flung up with a glove, the other draped across the belly
        limbPath(ctx, -56, -20, -78, -38, -86, -52, 15, '#ff7a2e');
        glove(ctx, -88, -54, 11, '#d95b1e');
        limb(ctx, -48, -8, -16, 2, 14, '#e86a24');
        glove(ctx, -14, 3, 10, '#d95b1e');
        // big dizzy stars circling the head
        dizzyStar(80, -44, 11);
        dizzyStar(96, -28, 12);
        dizzyStar(88, -6, 10);
      } else {
        // legs first: long and slim, pale boots pointing left
        limbPath(ctx, -58, -12, -82, -4, -94, 6, 10, '#0e4f47');
        limbPath(ctx, -52, -10, -78, 4, -90, 14, 10, '#115e54');
        bootL(ctx, -114, 0, 22, 10, '#e8f6f2', '#9fd8cc');
        bootL(ctx, -108, 10, 22, 10, '#e8f6f2', '#9fd8cc');
        // torso: narrow teal with a sash shade, scarf draped on the ground
        rrect(ctx, -64, -28, 112, 30, 10, '#2fd8c0', KO_OUT);
        rrect(ctx, -56, -22, 96, 10, 5, '#0f7a6e');
        ctx.strokeStyle = '#0f7a6e';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(40, -16);
        ctx.quadraticCurveTo(14, -6, -12, -2);
        ctx.stroke();
        // head with spiky hair, headband and X eyes
        circle(ctx, 56, -13, 14, '#f2c9a0', KO_OUT);
        ctx.fillStyle = '#0b3d38';
        ctx.beginPath();
        ctx.moveTo(44, -16); ctx.lineTo(48, -28); ctx.lineTo(56, -24);
        ctx.lineTo(62, -30); ctx.lineTo(68, -18); ctx.lineTo(66, -10);
        ctx.lineTo(46, -10); ctx.closePath(); ctx.fill();
        rrect(ctx, 42, -24, 30, 5, 2, '#ffd23c');
        xEye(53, -15, 5);
        xEye(63, -15, 5);
        // one arm flung up with a pale glove, the other draped
        limbPath(ctx, -52, -16, -72, -32, -78, -44, 9, '#2fd8c0');
        glove(ctx, -80, -46, 8, '#e8f6f2');
        limb(ctx, -44, -6, -14, 4, 9, '#25b3a0');
        glove(ctx, -12, 5, 8, '#e8f6f2');
        // big dizzy stars circling the head
        dizzyStar(72, -38, 11);
        dizzyStar(88, -24, 12);
        dizzyStar(80, -4, 10);
      }
      ctx.restore();
      return;
    }
    var S = scale || 1.625;
    if (!_off) {
      _off = document.createElement('canvas');
      _off.width = 240; _off.height = 240;
      _sil = document.createElement('canvas');
      _sil.width = 240; _sil.height = 240;
    }
    // render the body to the offscreen canvas: feet at (120, 220), y up
    var octx = _off.getContext('2d');
    octx.clearRect(0, 0, 240, 240);
    octx.save();
    octx.translate(120, 220);
    if (f.name === 'KARG') drawKarg(octx, f, t);
    else drawVex(octx, f, t);
    octx.restore();
    // dark silhouette: wherever the body has alpha, fill dark
    var sctx = _sil.getContext('2d');
    sctx.clearRect(0, 0, 240, 240);
    sctx.drawImage(_off, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = 'rgba(18, 7, 8, 0.92)';
    sctx.fillRect(0, 0, 240, 240);
    sctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    ctx.scale(S, S);
    if (f.state === 'hit') ctx.rotate(-0.15); // recoil lean, away from the blow
    // soft shadow on the rooftop
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, f.halfW + 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // silhouette enlarged ~4% around the body centre (local 0,-100),
    // then the body itself on top
    var K = 1.045;
    ctx.drawImage(_sil, -120 * K, -100 - 120 * K, 240 * K, 240 * K);
    ctx.drawImage(_off, -120, -220, 240, 240);
    ctx.restore();
  }

  function drawProjectile(ctx, p) {
    if (p.kind === 'bolt') {
      // Long-range bolt: a fat glowing head + a long comet trail, so the
      // signature move reads at a glance instead of a small dot mid-screen.
      ctx.save();
      var trails = [
        { len: 120, w: 12, a: 0.85 },
        { len: 88, w: 7, a: 0.55 },
        { len: 56, w: 4, a: 0.35 }
      ];
      ctx.lineCap = 'round';
      for (var i = 0; i < trails.length; i++) {
        var tr = trails[i];
        ctx.globalAlpha = tr.a;
        ctx.strokeStyle = '#6ff5e0';
        ctx.lineWidth = tr.w;
        ctx.beginPath();
        ctx.moveTo(p.x - p.dir * tr.len, p.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.9;
      var g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#6ff5e0');
      g.addColorStop(1, 'rgba(111,245,224,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
      ctx.stroke();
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
    // The KO'd loser, drawn ABOVE the dim (never under it): at 1.4x in the
    // open floor space right of the REMATCH button, head toward the winner,
    // over a warm spotlight pool so the body separates from the dark roof.
    // This is the same for either outcome — when VEX wins, the KO'd KARG
    // is drawn here too (previously he was never drawn at all, and VEX
    // was drawn twice: standing win pose + big victory pose).
    var loser = game.winner === 1 ? game.p2 : game.p1;
    var lx = 980, ly = GROUND_Y;
    ctx.save();
    ctx.translate(lx, ly - 6);
    ctx.scale(1, 0.42);
    var glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 220);
    glow.addColorStop(0, 'rgba(255, 214, 140, 0.45)');
    glow.addColorStop(0.6, 'rgba(255, 190, 110, 0.18)');
    glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath(); ctx.ellipse(lx, GROUND_Y + 6, 150, 10, 0, 0, Math.PI * 2); ctx.fill();
    var koPose = { name: loser.name, x: lx, y: ly, facing: -1, halfW: loser.halfW, height: loser.height, state: 'ko', frame: 0, player: loser.player };
    drawFighter(ctx, koPose, t, 1.4);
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

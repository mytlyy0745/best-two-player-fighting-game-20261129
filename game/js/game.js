/* game.js — the main loop, rounds, timer, projectiles, win detection and
   screens (title / fight / round-end / winner / pause). Best of 3 rounds,
   60 seconds a round, first to 2 round wins takes the match. */

var Game = (function () {
  var ROUND_SECONDS = 60;
  var WINS_TO_TAKE_MATCH = 2;

  var game = {
    screen: 'title',        // title | fight | winner | pause
    phase: 'intro',         // intro | fight | roundEnd (while screen === 'fight')
    round: 1,
    timer: ROUND_SECONDS,
    t: 0,
    p1: null, p2: null,
    projectiles: [],
    banner: null,           // {text, sub, framesLeft}
    roundEndTimer: 0,
    roundEndReason: '',
    winner: 0,              // 1 | 2 once the match is decided
    prevScreen: 'fight',
    photoFrozen: false,
    startBtn: { x: 530, y: 290, w: 220, h: 54 },
    rematchBtn: { x: 530, y: 330, w: 220, h: 54 },
    resumeBtn: { x: 530, y: 340, w: 220, h: 54 }
  };

  function init() {
    game.p1 = createFighter(1, 'KARG', 420, 1);
    game.p2 = createFighter(2, 'VEX', 860, -1);
    game.screen = 'title';
  }

  function showBanner(text, sub, frames) {
    game.banner = { text: text, sub: sub || '', framesLeft: frames, total: frames };
  }

  function startRound() {
    startRoundFighter(game.p1, 420, 1);
    startRoundFighter(game.p2, 860, -1);
    game.projectiles = [];
    Effects.clear();
    game.timer = ROUND_SECONDS;
    game.phase = 'intro';
    game.roundEndTimer = 0;
    showBanner('ROUND ' + game.round, 'First to 2 round wins', 70);
  }

  function newMatch() {
    game.p1.wins = 0;
    game.p2.wins = 0;
    game.round = 1;
    game.winner = 0;
    game.screen = 'fight';
    startRound();
  }

  // winner: 1 | 2 | 0 for a draw. reason: 'KO' | 'TIME' | 'DRAW'.
  function endRound(winner, reason) {
    if (game.phase === 'roundEnd') return;
    game.phase = 'roundEnd';
    game.roundEndReason = reason;
    game.roundEndTimer = 140;
    if (winner === 1 || winner === 2) {
      var w = winner === 1 ? game.p1 : game.p2;
      w.wins++;
      w.state = 'win'; w.frame = 0; w.attack = null;
      showBanner(reason === 'KO' ? 'K.O.!' : 'TIME UP', w.name + ' takes the round', 140);
      AudioSys.playKO();
    } else {
      showBanner('DRAW', 'No round win — fight it again', 140);
    }
    game.projectiles = [];
  }

  function spawnProjectile(owner) {
    var kind = MOVES[owner.name].special.kind;
    var dir = owner.facing;
    if (kind === 'bolt') {
      game.projectiles.push({
        kind: 'bolt', ownerName: owner.name, dir: dir,
        x: owner.x + dir * 60, y: owner.y - 112, vx: dir * 9, age: 0
      });
    } else {
      game.projectiles.push({
        kind: 'shockwave', ownerName: owner.name, dir: dir,
        x: owner.x + dir * 50, y: GROUND_Y - 10, vx: dir * 7, age: 0
      });
    }
    AudioSys.playSpecial();
  }

  function updateProjectiles() {
    var foeOf = function (p) { return p.ownerName === 'KARG' ? game.p2 : game.p1; };
    for (var i = game.projectiles.length - 1; i >= 0; i--) {
      var p = game.projectiles[i];
      p.x += p.vx;
      p.age++;
      if (p.x < -40 || p.x > 1320) { game.projectiles.splice(i, 1); continue; }
      var def = foeOf(p);
      if (def.state === 'ko') continue;
      var close = Math.abs(p.x - def.x) < def.halfW + 16;
      var vertical = p.kind === 'shockwave'
        ? def.onGround
        : (p.y > def.y - def.height - 10 && p.y < def.y + 10);
      if (close && vertical) {
        projectileHit(p, def);
        game.projectiles.splice(i, 1);
      }
    }
  }

  // Keep the fighters from walking through each other.
  function separateBodies() {
    var a = game.p1, b = game.p2;
    if (!a.onGround || !b.onGround) return;
    if (a.state === 'ko' || b.state === 'ko') return;
    var minDist = a.halfW + b.halfW + 4;
    var dx = b.x - a.x;
    if (Math.abs(dx) >= minDist) return;
    var push = (minDist - Math.abs(dx)) / 2;
    var dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, a.x - dir * push));
    b.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, b.x + dir * push));
  }

  function updateFight() {
    // Hitstop freezes the fighters and projectiles for a few frames.
    if (Effects.inHitstop()) { Effects.update(); return; }

    if (game.phase === 'intro') {
      if (game.banner) game.banner.framesLeft--;
      if (!game.banner || game.banner.framesLeft <= 0) {
        game.phase = 'fight';
        showBanner('FIGHT!', '', 40);
        AudioSys.playBell();
      }
      return;
    }

    if (game.phase === 'roundEnd') {
      game.roundEndTimer--;
      if (game.banner) game.banner.framesLeft--;
      if (game.roundEndTimer <= 0) {
        if (game.p1.wins >= WINS_TO_TAKE_MATCH || game.p2.wins >= WINS_TO_TAKE_MATCH) {
          game.winner = game.p1.wins >= WINS_TO_TAKE_MATCH ? 1 : 2;
          game.screen = 'winner';
          AudioSys.playWin();
        } else {
          game.round++;
          startRound();
        }
      }
      return;
    }

    // --- phase 'fight' ---
    Input.pollAttacks();
    Input.tickBuffers();
    fighterUpdate(game.p1, game.p2, true);
    fighterUpdate(game.p2, game.p1, true);
    separateBodies();

    if (game.p1.spawnedSpecial) { game.p1.spawnedSpecial = false; spawnProjectile(game.p1); }
    if (game.p2.spawnedSpecial) { game.p2.spawnedSpecial = false; spawnProjectile(game.p2); }
    updateProjectiles();

    if (game.banner) game.banner.framesLeft--;

    // Round timer: timeout goes to the fighter with more health.
    game.timer -= 1 / 60;
    if (game.timer <= 0) {
      game.timer = 0;
      if (game.p1.hp === game.p2.hp) endRound(0, 'DRAW');
      else endRound(game.p1.hp > game.p2.hp ? 1 : 2, 'TIME');
      return;
    }

    // A KO ends the round.
    if (game.p1.state === 'ko' || game.p2.state === 'ko') {
      endRound(game.p1.state === 'ko' ? 2 : 1, 'KO');
    }
  }

  function update() {
    if (game.photoFrozen) return;
    game.t++;
    Arena.updateEmbers();
    Effects.update();

    if (game.screen === 'title') {
      if (Input.wasPressed('Enter') || Input.clickedIn(game.startBtn)) {
        AudioSys.unlock();
        newMatch();
      }
      return;
    }

    if (game.screen === 'winner') {
      if (Input.wasPressed('Enter') || Input.clickedIn(game.rematchBtn)) {
        AudioSys.unlock();
        newMatch();
      }
      return;
    }

    if (game.screen === 'pause') {
      if (Input.wasPressed('Escape') || Input.wasPressed('KeyP') || Input.clickedIn(game.resumeBtn)) {
        game.screen = 'fight';
      } else if (Input.wasPressed('Enter')) {
        newMatch();
      }
      return;
    }

    // screen === 'fight'
    if (Input.wasPressed('Escape') || Input.wasPressed('KeyP')) {
      game.screen = 'pause';
      return;
    }
    updateFight();
  }

  function draw(ctx) {
    ctx.save();
    if (game.screen === 'title') {
      Render.drawTitle(ctx, game, game.t);
      ctx.restore();
      return;
    }

    Arena.draw(ctx, game.t);
    Effects.applyShake(ctx);
    for (var i = 0; i < game.projectiles.length; i++) Render.drawProjectile(ctx, game.projectiles[i]);
    // On the winner screen the big victory pose is drawn by drawWinner, so the
    // world must not draw the same fighter a second time behind it. The
    // KO'd loser is drawn AFTER drawWinner instead, so the fallen body
    // sits on top of the dark winner overlay and stays legible.
    var S = game.photoScale || undefined;
    if (game.screen !== 'winner') Render.drawFighter(ctx, game.p1, game.t, S);
    if (game.screen !== 'winner') Render.drawFighter(ctx, game.p2, game.t, S);
    Effects.drawShimmers(ctx);
    Effects.drawSparks(ctx);
    ctx.restore();

    Render.drawHUD(ctx, game);

    if (game.banner && game.banner.framesLeft > 0 && game.screen === 'fight') {
      var a = Math.min(1, game.banner.framesLeft / 12);
      var bannerY = game.banner.y || 210;
      ctx.save();
      ctx.globalAlpha = a;
      Render.bigText(ctx, game.banner.text, bannerY, game.banner.size || 68, '#ffd23c');
      if (game.banner.sub) {
        ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(game.banner.sub, 640, bannerY + 38);
      }
      ctx.restore();
    }

    if (game.screen === 'winner') Render.drawWinner(ctx, game, game.t);
    if (game.screen === 'winner') Render.drawFighter(ctx, game.p2, game.t);
    if (game.screen === 'pause') Render.drawPause(ctx, game);
  }

  // ---------- deterministic staged scenes for screenshots ----------
  // URL params (?scene=clash&p1hp=55&p2hp=70) freeze one exact frame of the
  // game's own render code — no compositing, no edits.
  function applyPhotoScene(scene, params) {
    var num = function (k, d) {
      var v = parseFloat(params.get(k));
      return isNaN(v) ? d : v;
    };
    game.screen = 'fight';
    game.phase = 'fight';
    game.round = 1;
    game.timer = num('timer', 47);
    game.p1.wins = Math.floor(num('p1wins', 0));
    game.p2.wins = Math.floor(num('p2wins', 0));
    game.p1.hp = num('p1hp', 100);
    game.p2.hp = num('p2hp', 100);
    game.banner = null;
    game.projectiles = [];
    game.photoScale = null;
    Effects.clear();

    if (scene === 'clash') {
      // Full-impact frame: Karg mid-slam, Vex reeling, big burst at the
      // contact point, FIGHT! banner raised above the fighters so it
      // clears Karg's arm. Fighters staged 10% larger than in play so
      // they fill the cover instead of floating in the middle.
      game.photoScale = 1.8;
      startRoundFighter(game.p1, 530, 1);
      startRoundFighter(game.p2, 730, -1);
      game.p1.hp = num('p1hp', 55); game.p2.hp = num('p2hp', 70);
      game.p1.state = 'heavy'; game.p1.attack = 'heavy'; game.p1.frame = 13;
      game.p2.state = 'hit'; game.p2.frame = 2; game.p2.lastHitstun = 14;
      Effects.spawnSpark(665, 310, '#ffb347', 22, 5);
      // Banner sits high (y 132) so it clears Karg's raised slam arm.
      game.banner = { text: 'FIGHT!', sub: '', framesLeft: 9999, total: 9999, size: 34, y: 132 };
    } else if (scene === 'special') {
      // Mid-range bolt, a breath from landing: the fighters close up so
      // both bodies and the bolt fill the centre, Karg braced in a block
      // with the guard shimmer up as the bolt bears down on his guard —
      // no dead middle, no flat idle. Fighters staged larger, as on the
      // cover, so the frame reads at contact-sheet size.
      game.photoScale = 1.8;
      startRoundFighter(game.p1, 520, 1);
      startRoundFighter(game.p2, 860, -1);
      game.p1.hp = num('p1hp', 82); game.p2.hp = num('p2hp', 64);
      game.p1.state = 'block'; game.p1.blocking = true;
      game.p2.state = 'special'; game.p2.attack = 'special'; game.p2.frame = 18;
      game.projectiles.push({ kind: 'bolt', ownerName: 'VEX', dir: -1, x: 700, y: 282, vx: -9, age: 6 });
      Effects.spawnSpark(700, 282, '#6ff5e0', 14, 6);
    } else if (scene === 'shockwave') {
      startRoundFighter(game.p1, 400, 1);
      startRoundFighter(game.p2, 900, -1);
      game.p1.hp = num('p1hp', 76); game.p2.hp = num('p2hp', 58);
      game.p1.state = 'special'; game.p1.attack = 'special'; game.p1.frame = 20;
      game.projectiles.push({ kind: 'shockwave', ownerName: 'KARG', dir: 1, x: 640, y: GROUND_Y - 10, vx: 7, age: 8 });
    } else if (scene === 'winner') {
      // Finished match: final round (3), timer at 0 — consistent with the
      // "Rounds 2–1" score the winner screen shows.
      game.round = 3;
      game.timer = 0;
      game.p1.wins = 2; game.p2.wins = 1;
      game.p1.hp = num('p1hp', 34); game.p2.hp = 0;
      startRoundFighter(game.p1, 420, 1);
      startRoundFighter(game.p2, 900, -1);
      game.p1.hp = 34; game.p2.hp = 0;
      game.p1.state = 'win'; game.p1.frame = 0;
      game.p2.state = 'ko'; game.p2.frame = 0;
      game.winner = 1;
      game.screen = 'winner';
    } else if (scene === 'block') {
      // Wide spacing: the two bodies stay separate, the block spark lands
      // in the clear gap between Karg's guard and Vex's jab fist.
      startRoundFighter(game.p1, 560, 1);
      startRoundFighter(game.p2, 780, -1);
      game.p1.hp = num('p1hp', 78); game.p2.hp = num('p2hp', 66);
      game.p1.state = 'block'; game.p1.blocking = true;
      game.p2.state = 'jab'; game.p2.attack = 'jab'; game.p2.frame = 5;
      Effects.spawnSpark(660, 245, '#9fd8ff', 12, 6);
      Effects.spawnBlockShimmer(game.p1);
    }
    game.photoFrozen = true;
  }

  // ---------- debug hook for play-testing ----------
  function debugHook() {
    return {
      state: function () {
        return {
          screen: game.screen, phase: game.phase, round: game.round,
          timer: Math.round(game.timer * 10) / 10, winner: game.winner,
          p1: { hp: game.p1.hp, x: Math.round(game.p1.x), state: game.p1.state, wins: game.p1.wins },
          p2: { hp: game.p2.hp, x: Math.round(game.p2.x), state: game.p2.state, wins: game.p2.wins },
          projectiles: game.projectiles.length
        };
      },
      start: function () { newMatch(); },
      setHp: function (a, b) { game.p1.hp = a; game.p2.hp = b; },
      forceKO: function (winner) {
        var loser = winner === 1 ? game.p2 : game.p1;
        loser.hp = 0; loser.state = 'ko'; loser.frame = 0;
      },
      key: function (code) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: code }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: code }));
      },
      holdKey: function (code, down) {
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: code }));
      }
    };
  }

  game.init = init;
  game.newMatch = newMatch;
  game.update = update;
  game.draw = draw;
  game.applyPhotoScene = applyPhotoScene;
  game.debugHook = debugHook;
  return game;
})();

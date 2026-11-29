/* fighter.js — fighter state machine and the move table.
   States: idle, walk, jump, crouch, block, jab, heavy, special, hit, ko, win.
   Every move has distinct reach (range), startup, active and recovery frames,
   so the match-up reads: Karg hits harder up close, Vex is faster and reaches
   further with her bolt. */

var GROUND_Y = 400;
var ARENA_LEFT = 70;
var ARENA_RIGHT = 1210;
var GRAVITY = 0.9;

// Move table: range px from the fighter's centre, frames, damage, pushback,
// hitstun, and the hitstop/shake a clean hit buys. Specials fire projectiles.
var MOVES = {
  KARG: {
    walkSpeed: 2.6, halfW: 34, height: 150,
    jab:     { range: 72,  startup: 4,  active: 3, recovery: 9,  dmg: 5,  push: 3, hitstun: 10, blockstun: 6,  hitstop: 3, shake: 2 },
    heavy:   { range: 98,  startup: 12, active: 4, recovery: 19, dmg: 13, push: 7, hitstun: 16, blockstun: 9,  hitstop: 5, shake: 7 },
    special: { range: 0,   startup: 16, active: 2, recovery: 26, dmg: 10, push: 5, hitstun: 14, blockstun: 8,  hitstop: 4, shake: 5, kind: 'shockwave' }
  },
  VEX: {
    walkSpeed: 3.7, halfW: 26, height: 138,
    jab:     { range: 64,  startup: 3,  active: 3, recovery: 7,  dmg: 4,  push: 2, hitstun: 9,  blockstun: 5,  hitstop: 3, shake: 2 },
    heavy:   { range: 90,  startup: 10, active: 4, recovery: 16, dmg: 10, push: 6, hitstun: 14, blockstun: 8,  hitstop: 4, shake: 5 },
    special: { range: 0,   startup: 14, active: 2, recovery: 22, dmg: 9,  push: 4, hitstun: 12, blockstun: 7,  hitstop: 4, shake: 4, kind: 'bolt' }
  }
};

function createFighter(player, name, x, facing) {
  var spec = MOVES[name];
  return {
    player: player, name: name, x: x, y: GROUND_Y, vx: 0, vy: 0,
    facing: facing, halfW: spec.halfW, height: spec.height,
    walkSpeed: spec.walkSpeed, hp: 100, wins: 0,
    state: 'idle', frame: 0, attack: null, hasHit: false,
    spawnedSpecial: false, onGround: true, blocking: false
  };
}

function isAttackState(f) {
  return f.state === 'jab' || f.state === 'heavy' || f.state === 'special';
}

function startAttack(f, move) {
  f.state = move;
  f.attack = move;
  f.frame = 0;
  f.hasHit = false;
  f.spawnedSpecial = false;
}

function startRoundFighter(f, x, facing) {
  f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
  f.facing = facing; f.hp = 100;
  f.state = 'idle'; f.frame = 0; f.attack = null; f.hasHit = false;
  f.spawnedSpecial = false; f.onGround = true; f.blocking = false;
}

// Face the opponent while standing on the ground and not mid-attack.
function faceFoe(f, foe) {
  if (!f.onGround || isAttackState(f) || f.state === 'hit' || f.state === 'ko') return;
  f.facing = foe.x >= f.x ? 1 : -1;
}

// One melee hit check during the active frames of a jab/heavy.
function meleeHitCheck(att, def) {
  var move = MOVES[att.name][att.attack];
  var reach = att.x + att.facing * move.range;
  var front = def.x - def.facing * def.halfW; // nearest edge of defender
  var inReach = att.facing === 1 ? reach >= def.x - def.halfW : reach <= def.x + def.halfW;
  var lowEnough = def.y >= GROUND_Y - 110; // can't swat a high jumper
  if (inReach && lowEnough && !att.hasHit) {
    att.hasHit = true;
    applyHit(att, def, move, reach, def.y - def.height * 0.55);
  }
}

function blockedHit(att, def, move) {
  var chip = move.dmg >= 10 ? 2 : 1;
  def.hp = Math.max(0, def.hp - chip);
  def.x += att.facing * move.push * 0.6;
  def.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, def.x));
  Effects.spawnSpark(att.x + att.facing * move.range * 0.8, def.y - def.height * 0.6, '#9fd8ff', 8);
  Effects.spawnBlockShimmer(def);
  AudioSys.playBlock();
}

function cleanHit(att, def, move, hx, hy) {
  def.hp = Math.max(0, def.hp - move.dmg);
  def.x += att.facing * move.push;
  def.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, def.x));
  def.state = 'hit';
  def.frame = 0;
  def.attack = null;
  def.lastHitstun = move.hitstun;
  Effects.spawnSpark(hx, hy, att.name === 'KARG' ? '#ffb347' : '#5ff2d6', 14);
  Effects.addShake(move.shake);
  Effects.setHitstop(move.hitstop);
  AudioSys.playHit(move.dmg >= 10);
  if (def.hp <= 0) {
    def.state = 'ko';
    def.frame = 0;
    Effects.spawnSpark(def.x, def.y - def.height * 0.5, '#ffffff', 22);
    Effects.addShake(9);
  }
}

// Resolve one hit: blocked (chip damage, shimmer) or clean (damage + stun).
function applyHit(att, def, move, hx, hy) {
  var defBlocking = def.state === 'block' && def.facing !== att.facing;
  if (defBlocking) blockedHit(att, def, move);
  else cleanHit(att, def, move, hx, hy);
}

// Projectile (bolt / shockwave) connecting with a fighter.
function projectileHit(proj, def) {
  var move = MOVES[proj.ownerName][ 'special'];
  var defBlocking = def.state === 'block' && def.facing !== proj.dir;
  if (defBlocking) {
    def.hp = Math.max(0, def.hp - 1);
    Effects.spawnBlockShimmer(def);
    AudioSys.playBlock();
  } else {
    def.hp = Math.max(0, def.hp - move.dmg);
    def.state = 'hit';
    def.frame = 0;
    def.attack = null;
    def.lastHitstun = move.hitstun;
    Effects.spawnSpark(proj.x, proj.y, proj.kind === 'bolt' ? '#6ff5e0' : '#ff9a3c', 16);
    Effects.addShake(move.shake);
    Effects.setHitstop(move.hitstop);
    AudioSys.playHit(true);
    if (def.hp <= 0) {
      def.state = 'ko';
      def.frame = 0;
      Effects.addShake(9);
    }
  }
}

function fighterUpdate(f, foe, canAct) {
  f.frame++;
  if (f.state === 'ko' || f.state === 'win') return;

  // --- mid-attack: advance through startup / active / recovery ---
  if (isAttackState(f)) {
    var move = MOVES[f.name][f.attack];
    var activeStart = move.startup;
    var activeEnd = move.startup + move.active;
    if (f.frame === activeStart + 1) {
      if (f.attack === 'special') {
        f.spawnedSpecial = true; // game.js turns this into a projectile
      } else {
        meleeHitCheck(f, foe);
      }
    }
    // A late active frame can still catch a foe who walked into range.
    if (f.attack !== 'special' && f.frame > activeStart + 1 && f.frame <= activeEnd) {
      meleeHitCheck(f, foe);
    }
    if (f.frame >= activeEnd + move.recovery) {
      f.state = 'idle'; f.frame = 0; f.attack = null;
    }
    return;
  }

  // --- hitstun ---
  if (f.state === 'hit') {
    var stun = f.lastHitstun || 12;
    if (f.frame >= stun) { f.state = 'idle'; f.frame = 0; }
    return;
  }

  if (!canAct) { f.state = 'idle'; return; }

  // --- free: buffered attack comes out first ---
  var buffered = Input.takeBuffered(f.player);
  if (buffered && f.onGround) {
    startAttack(f, buffered);
    return;
  }

  faceFoe(f, foe);

  // --- block (hold): crouched guard, no walking ---
  if (f.onGround && Input.blocking(f.player)) {
    f.state = 'block'; f.blocking = true; f.vx = 0;
    return;
  }
  f.blocking = false;

  // --- jump ---
  if (f.onGround && Input.jumpPressed(f.player)) {
    f.vy = -14.5;
    f.onGround = false;
    f.state = 'jump';
    AudioSys.playJump();
    return;
  }

  // --- walk ---
  var dir = Input.moveDir(f.player);
  if (f.onGround && dir !== 0) {
    f.state = 'walk';
    f.x += dir * f.walkSpeed;
  } else if (f.onGround) {
    f.state = 'idle';
  }

  // --- gravity / landing ---
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    f.x += dir * f.walkSpeed * 0.7;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y; f.vy = 0; f.onGround = true;
      f.state = 'idle'; f.frame = 0;
    }
  }

  f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
}

/* input.js — keyboard + mouse state, per-player key mapping, input buffering.
   One keyboard, two players. A move pressed a few frames before the fighter
   recovers is buffered and comes out as soon as the fighter is free. */

var Input = (function () {
  var down = {};        // code -> true while held
  var pressed = {};    // code -> true only on the frame it went down
  var mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  // Per-player control maps. P1 on the left hand, P2 on arrows + right hand.
  var MAP = {
    1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
         jab: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
    2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
         jab: 'KeyK', heavy: 'KeyL', special: 'Semicolon', specialAlt: 'Comma' }
  };

  var BUFFER_FRAMES = 9; // how long a pressed attack waits for recovery to end
  var buffers = { 1: [], 2: [] }; // { move, framesLeft }

  function isDown(code) { return !!down[code]; }

  function wasPressed(code) {
    if (pressed[code]) { pressed[code] = false; return true; }
    return false;
  }

  // Queue an attack for a player; consumed by the fighter update.
  function bufferMove(player, move) {
    var b = buffers[player];
    for (var i = 0; i < b.length; i++) if (b[i].move === move) return;
    b.push({ move: move, framesLeft: BUFFER_FRAMES });
  }

  // Pull the oldest buffered attack that is still fresh, or null.
  function takeBuffered(player) {
    var b = buffers[player];
    for (var i = 0; i < b.length; i++) {
      if (b[i].framesLeft > 0) return b.splice(i, 1)[0].move;
    }
    return null;
  }

  function tickBuffers() {
    [1, 2].forEach(function (p) {
      buffers[p].forEach(function (b) { b.framesLeft--; });
      buffers[p] = buffers[p].filter(function (b) { return b.framesLeft > 0; });
    });
  }

  // Read the held movement keys for a player: -1 left, +1 right, 0 none.
  function moveDir(player) {
    var m = MAP[player];
    var d = 0;
    if (isDown(m.left)) d -= 1;
    if (isDown(m.right)) d += 1;
    return d;
  }

  function blocking(player) { return isDown(MAP[player].block); }
  function jumpPressed(player) { return wasPressed(MAP[player].jump); }

  // Poll attack keys once per frame and buffer whatever was pressed.
  function pollAttacks() {
    [1, 2].forEach(function (p) {
      var m = MAP[p];
      if (wasPressed(m.jab)) bufferMove(p, 'jab');
      if (wasPressed(m.heavy)) bufferMove(p, 'heavy');
      if (wasPressed(m.special) || (m.specialAlt && wasPressed(m.specialAlt))) bufferMove(p, 'special');
    });
  }

  function attach(canvas) {
    window.addEventListener('keydown', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) >= 0) {
        e.preventDefault();
      }
      if (!e.repeat) pressed[e.code] = true;
      down[e.code] = true;
    });
    window.addEventListener('keyup', function (e) { down[e.code] = false; });
    window.addEventListener('blur', function () { down = {}; });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('click', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
      mouse.clicked = true;
    });
  }

  // True once if the mouse was clicked inside rect {x,y,w,h} since last check.
  function clickedIn(rect) {
    if (!mouse.clicked) return false;
    mouse.clicked = false;
    return mouse.clickX >= rect.x && mouse.clickX <= rect.x + rect.w &&
           mouse.clickY >= rect.y && mouse.clickY <= rect.y + rect.h;
  }
  function consumeClick() { mouse.clicked = false; }
  function hoverIn(rect) {
    return mouse.x >= rect.x && mouse.x <= rect.x + rect.w &&
           mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
  }

  return {
    attach: attach, isDown: isDown, wasPressed: wasPressed,
    moveDir: moveDir, blocking: blocking, jumpPressed: jumpPressed,
    bufferMove: bufferMove, takeBuffered: takeBuffered, tickBuffers: tickBuffers,
    pollAttacks: pollAttacks, clickedIn: clickedIn, consumeClick: consumeClick,
    hoverIn: hoverIn, mouse: mouse
  };
})();

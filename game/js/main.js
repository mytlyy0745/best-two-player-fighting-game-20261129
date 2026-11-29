/* main.js — entry point: wire the canvas, the input and the game together,
   then run the frame loop. A ?scene=... URL param stages one frozen frame
   of the game's own render code for screenshots. */

(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  Input.attach(canvas);
  Arena.init(20261129);
  Game.init();

  // Deterministic staged scene for screenshots, e.g.
  //   ?scene=clash&p1hp=55&p2hp=70
  //   ?scene=special | ?scene=winner | ?scene=block | ?scene=shockwave
  var params = new URLSearchParams(window.location.search);
  var scene = params.get('scene');
  if (scene) {
    Game.applyPhotoScene(scene, params);
  }

  // Debug hook for play-testing in a headless browser.
  window.__fight = Game.debugHook();

  function loop() {
    Game.update();
    Game.draw(ctx);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

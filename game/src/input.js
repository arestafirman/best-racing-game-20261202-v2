// Neon Rain — keyboard + mouse input.
window.NR = window.NR || {};

NR.Input = {
  keys: {},
  mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },

  init: function init(canvas) {
    window.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      NR.Audio.init();
    });
    window.addEventListener("keyup", (e) => { this.keys[e.code] = false; });
    canvas.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener("mousedown", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.clicked = true;
      NR.Audio.init();
    });
    canvas.addEventListener("touchstart", () => NR.Audio.init(), { passive: true });
  },

  // Driving input for the player car.
  drive: function drive() {
    const k = this.keys;
    const up = k.ArrowUp || k.KeyW;
    const down = k.ArrowDown || k.KeyS;
    const left = k.ArrowLeft || k.KeyA;
    const right = k.ArrowRight || k.KeyD;
    return {
      throttle: up ? 1 : 0,
      brake: !!down,
      steer: (left ? -1 : 0) + (right ? 1 : 0),
      nitro: !!(k.ShiftLeft || k.ShiftRight || k.Space),
    };
  },

  pressed: function pressed(code) {
    if (this.keys[code]) { this.keys[code] = false; return true; }
    return false;
  },

  consumeClick: function consumeClick() {
    if (this.mouse.clicked) { this.mouse.clicked = false; return { x: this.mouse.clickX, y: this.mouse.clickY }; }
    return null;
  },
};

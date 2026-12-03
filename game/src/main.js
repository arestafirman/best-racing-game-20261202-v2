// Neon Rain — game state machine, main loop, camera, race flow.
window.NR = window.NR || {};

NR.Game = {
  state: "select", // select | countdown | race | results
  tracks: [],
  track: null,
  selectedTrack: 0,
  cars: [],
  player: null,
  city: [],
  cam: { x: 0, y: 0, w: 1280, h: 800, zoom: 0.92 },
  countdown: 3,
  countTimer: 0,
  raceTime: 0,
  raceStart: 0,
  selectCards: [],
  shotFrames: 0,
  time: 0,

  init: function init() {
    this.tracks = NR.buildAllTracks();
    this.track = this.tracks[0];
    this.city = NR.buildCity(this.track);
    NR.Rain.init(7);
    const canvas = document.getElementById("game");
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    NR.Input.init(canvas);
    this.startRace(this.selectedTrack, true);
    this.state = "select";
    this._last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  startRace: function startRace(trackIdx, toCountdown) {
    this.selectedTrack = trackIdx;
    this.track = this.tracks[trackIdx];
    this.city = NR.buildCity(this.track);
    this.cars = [];
    for (let i = 0; i < NR.CARS.length; i++) {
      const car = NR.newCar(NR.CARS[i], this.track, i);
      car.skill = NR.aiSkill(car, i);
      this.cars.push(car);
    }
    this.player = this.cars[0];
    this.raceTime = 0;
    this.countdown = 3;
    this.countTimer = 0;
    this.state = toCountdown ? "countdown" : "race";
    this.snapCamera(true);
  },

  beginGreen: function beginGreen() {
    this.raceStart = this.time;
    for (let i = 0; i < this.cars.length; i++) {
      this.cars[i].lapStart = this.time;
      this.cars[i].raceStart = this.time;
      this.cars[i].raceTime = 0;
    }
    this.state = "race";
    NR.Audio.beep(880);
  },

  snapCamera: function snapCamera(instant) {
    const p = this.player;
    const z = this.cam.zoom;
    const vw = NR.CONFIG.viewW / z, vh = NR.CONFIG.viewH / z;
    const tx = p.x - vw / 2, ty = p.y - vh / 2;
    if (instant) { this.cam.x = tx; this.cam.y = ty; }
    else {
      this.cam.x += (tx - this.cam.x) * 0.08;
      this.cam.y += (ty - this.cam.y) * 0.08;
    }
    this.cam.w = vw; this.cam.h = vh;
  },

  update: function update(dt) {
    this.time += dt;
    if (this.state === "select") {
      // Keyboard pick: 1/2/3, Enter to race.
      for (let i = 0; i < 3; i++) {
        if (NR.Input.pressed("Digit" + (i + 1)) || NR.Input.pressed("Numpad" + (i + 1))) {
          this.selectedTrack = i;
          NR.Audio.beep(520);
        }
      }
      const click = NR.Input.consumeClick();
      if (click) {
        for (let i = 0; i < this.selectCards.length; i++) {
          const c = this.selectCards[i];
          if (click.x >= c.x && click.x <= c.x + c.w && click.y >= c.y && click.y <= c.y + c.h) {
            this.selectedTrack = c.idx;
            this.startRace(c.idx, true);
            return;
          }
        }
      }
      if (NR.Input.pressed("Enter") || NR.Input.pressed("Space")) {
        this.startRace(this.selectedTrack, true);
      }
      return;
    }
    if (this.state === "countdown") {
      this.countTimer += dt;
      const n = 3 - Math.floor(this.countTimer);
      if (n !== this.countdown) {
        this.countdown = n;
        NR.Audio.beep(n > 0 ? 440 : 880);
      }
      if (this.countTimer >= 3) this.beginGreen();
      return;
    }
    if (this.state === "race") {
      this.raceTime += dt;
      const drive = NR.Input.drive();
      NR.stepCar(this.player, drive, this.track, dt, this.time);
      for (let i = 1; i < this.cars.length; i++) {
        const ai = this.cars[i];
        const d = NR.aiDrive(ai, this.track, this.player, dt);
        // Per-rival pace cap.
        if (ai.throttle > 0 && ai.speed > NR.CONFIG.maxSpeed * ai.skill && !ai.nitro) {
          d.throttle = 0.25;
        }
        NR.stepCar(ai, d, this.track, dt, this.time);
        ai.raceTime = this.time - this.raceStart;
      }
      this.player.raceTime = this.time - this.raceStart;
      NR.separateCars(this.cars);
      NR.Audio.update(this.player.speed, this.player.boosting, this.player.drifting, true);
      // All cars finished, or the player finished and 20 s passed.
      const allDone = this.cars.every((c) => c.finished);
      if (allDone || (this.player.finished && this.time - this.player.finishTime > 20)) {
        for (let i = 0; i < this.cars.length; i++) {
          const c = this.cars[i];
          if (!c.finished) {
            c.finished = true;
            c.finishTime = this.time;
            c.totalTime = this.time - this.raceStart;
          }
        }
        this.state = "results";
      }
      if (NR.Input.pressed("KeyR")) this.startRace(this.selectedTrack, true);
      if (NR.Input.pressed("KeyT")) { this.state = "select"; }
      return;
    }
    if (this.state === "results") {
      if (NR.Input.pressed("KeyR")) this.startRace(this.selectedTrack, true);
      if (NR.Input.pressed("KeyT")) { this.state = "select"; }
    }
  },

  render: function render(dt) {
    const ctx = this.ctx, W = NR.CONFIG.viewW, H = NR.CONFIG.viewH;
    ctx.clearRect(0, 0, W, H);
    if (this.state === "select") {
      NR.drawSelect(ctx, this);
      return;
    }
    // World view with camera.
    this.snapCamera(false);
    const z = this.cam.zoom;
    ctx.save();
    ctx.scale(z, z);
    ctx.translate(-this.cam.x, -this.cam.y);
    NR.drawCity(ctx, this.city, this.cam);
    NR.drawTrack(ctx, this.track);
    NR.drawTrails(ctx, this.cars);
    NR.drawGantry(ctx, this.track);
    const order = NR.raceOrder(this.cars);
    for (let i = order.length - 1; i >= 0; i--) {
      const c = order[i];
      if (c !== this.player) NR.drawCar(ctx, c, false);
    }
    NR.drawCar(ctx, this.player, true);
    ctx.restore();
    // Screen-space rain + speed lines.
    NR.Rain.draw(ctx, dt);
    NR.drawSpeedLines(ctx, this.player.boosting && this.state === "race");
    // HUD on top (results draws its own full screen).
    if (this.state === "race" || this.state === "countdown") {
      NR.drawHud(ctx, this);
    }
    if (this.state === "countdown") NR.drawCountdown(ctx, this);
    if (this.state === "results") NR.drawResults(ctx, this);
    // Staged-screenshot readiness flag.
    if (window.__shotStage) {
      this.shotFrames++;
      if (this.shotFrames >= 20) window.__shotReady = true;
    }
  },

  loop: function loop(t) {
    const dt = Math.min(0.05, (t - this._last) / 1000 || 0.016);
    this._last = t;
    this.update(dt);
    this.render(dt);
    requestAnimationFrame((tt) => this.loop(tt));
  },
};

window.addEventListener("load", () => {
  NR.Game.init();
  NR.applyShot(window.location.search);
});

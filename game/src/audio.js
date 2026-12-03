// Neon Rain — WebAudio synth: engine hum + skid noise, no audio files.
window.NR = window.NR || {};

NR.Audio = {
  ctx: null, engineOsc: null, engineGain: null, skidSrc: null, skidGain: null,
  started: false,

  init: function init() {
    if (this.started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = "sawtooth";
      this.engineOsc.frequency.value = 60;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass"; filt.frequency.value = 900;
      this.engineOsc.connect(filt); filt.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      // Skid: looped white noise through a bandpass.
      const len = this.ctx.sampleRate * 1;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.skidSrc = this.ctx.createBufferSource();
      this.skidSrc.buffer = buf; this.skidSrc.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 1.2;
      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.value = 0;
      this.skidSrc.connect(bp); bp.connect(this.skidGain);
      this.skidGain.connect(this.ctx.destination);
      this.skidSrc.start();
      this.started = true;
    } catch (e) { /* audio is optional; the game plays silent */ }
  },

  update: function update(speed, boosting, drifting, racing) {
    if (!this.started || !this.ctx) return;
    try {
      if (this.ctx.state === "suspended") this.ctx.resume();
      const rpm = 55 + Math.abs(speed) / 620 * 165 + (boosting ? 28 : 0);
      this.engineOsc.frequency.setTargetAtTime(rpm, this.ctx.currentTime, 0.05);
      this.engineGain.gain.setTargetAtTime(racing ? 0.045 : 0.0, this.ctx.currentTime, 0.1);
      this.skidGain.gain.setTargetAtTime(drifting ? 0.05 : 0.0, this.ctx.currentTime, 0.06);
    } catch (e) { /* ignore */ }
  },

  beep: function beep(freq) {
    if (!this.started || !this.ctx) return;
    try {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = "square"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + 0.2);
    } catch (e) { /* ignore */ }
  },
};

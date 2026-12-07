export class EngineAudio {
  constructor(ctx, outputNode) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.ready = false;
    this.lastGear = 1;
  }

  init() {
    if (this.ready) return;
    const ctx = this.ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0;

    // Dual-stage exhaust & intake formant filtering for authentic screaming V8/Hyperprototype tone
    this.lowpass = ctx.createBiquadFilter();
    this.lowpass.type = 'lowpass';
    this.lowpass.frequency.value = 900;
    this.lowpass.Q.value = 2.8;

    this.formantPeak = ctx.createBiquadFilter();
    this.formantPeak.type = 'peaking';
    this.formantPeak.frequency.value = 420;
    this.formantPeak.Q.value = 2.2;
    this.formantPeak.gain.value = 5.5;

    this.shaper = ctx.createWaveShaper();
    this.shaper.curve = this._makeSoftClipCurve(36);

    // 6-oscillator harmonic choir (Sub + Fundamental + 2nd + 3rd + 4th + 6th screaming overtone)
    const specs = [
      { type: 'sine', gain: 0.42 },     // Sub-bass chest rumble
      { type: 'sawtooth', gain: 0.46 }, // Firing fundamental
      { type: 'sawtooth', gain: 0.34 }, // 2nd harmonic growl
      { type: 'triangle', gain: 0.26 }, // 3rd harmonic midrange bark
      { type: 'sawtooth', gain: 0.20 }, // 4th harmonic F1 scream
      { type: 'sine', gain: 0.14 }      // 6th harmonic high-RPM wail
    ];

    this.oscs = [];
    this.oscGains = [];
    for (const sp of specs) {
      const osc = ctx.createOscillator();
      osc.type = sp.type;
      const g = ctx.createGain();
      g.gain.value = sp.gain;
      osc.connect(g).connect(this.shaper);
      osc.start();
      this.oscs.push(osc);
      this.oscGains.push(g);
    }

    this.shaper.connect(this.formantPeak);
    this.formantPeak.connect(this.lowpass);
    this.lowpass.connect(this.masterGain);
    this.masterGain.connect(this.outputNode);

    this.ready = true;
  }

  _makeSoftClipCurve(amount) {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * (1 + amount * 0.08));
    }
    return curve;
  }

  playIgnition() {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.06, now);
    this.masterGain.gain.linearRampToValueAtTime(0.45, now + 0.16);
    this.masterGain.gain.linearRampToValueAtTime(0.24, now + 0.55);
  }

  _playShiftPop() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(this.outputNode);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  update(state) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;

    if (state.gear !== this.lastGear) {
      if (state.gear > 0 && this.lastGear > 0) {
        this._playShiftPop();
      }
      this.lastGear = state.gear;
    }

    const rpmNorm = Math.max(0, Math.min(1.05, state.rpm / state.rpmLimit));
    const baseFreq = Math.max(44, (state.rpm / 60) * 2.35);

    // Slight organic detune for rich multi-cylinder texture
    const ratios = [0.5, 1.0, 2.004, 2.992, 4.01, 5.98];
    for (let i = 0; i < this.oscs.length; i++) {
      this.oscs[i].frequency.setTargetAtTime(baseFreq * ratios[i], now, 0.016);
    }

    // High-RPM harmonics bloom as RPM climbs
    this.oscGains[4].gain.setTargetAtTime(0.10 + rpmNorm * 0.22, now, 0.03);
    this.oscGains[5].gain.setTargetAtTime(0.04 + Math.pow(rpmNorm, 2) * 0.20, now, 0.03);

    const load = Math.max(0.18, state.throttle * 0.88 + state.downshiftBlip * 0.65);
    const cutoff = 460 + rpmNorm * 3400 + load * 1200 + (state.overboostActive ? 600 : 0);
    this.lowpass.frequency.setTargetAtTime(cutoff, now, 0.025);
    this.formantPeak.frequency.setTargetAtTime(280 + rpmNorm * 650, now, 0.03);

    const limiterCut = state.revLimiterActive && Math.floor(now * 32) % 2 === 0 ? 0.32 : 1.0;
    const shiftCut = state.shiftTimer > 0 ? 0.22 : 1.0;
    const vol = (0.18 + load * 0.24 + rpmNorm * 0.14) * limiterCut * shiftCut;
    this.masterGain.gain.setTargetAtTime(vol, now, 0.02);
  }
}

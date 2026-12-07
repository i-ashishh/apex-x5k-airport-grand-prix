export class TurboAudio {
  constructor(ctx, outputNode) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.ready = false;
  }

  init() {
    if (this.ready) return;
    const ctx = this.ctx;

    this.turboOsc = ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboGain = ctx.createGain();
    this.turboGain.gain.value = 0;

    this.hybridOsc = ctx.createOscillator();
    this.hybridOsc.type = 'triangle';
    this.hybridGain = ctx.createGain();
    this.hybridGain.gain.value = 0;

    this.turboOsc.connect(this.turboGain).connect(this.outputNode);
    this.hybridOsc.connect(this.hybridGain).connect(this.outputNode);

    this.turboOsc.start();
    this.hybridOsc.start();
    this.ready = true;
  }

  update(state) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const boostNorm = Math.min(1, state.boostBar / 5.5);

    const turboFreq = 1250 + boostNorm * 3800;
    this.turboOsc.frequency.setTargetAtTime(turboFreq, now, 0.035);
    this.turboGain.gain.setTargetAtTime(boostNorm * 0.065 + state.wastegateBlowoff * 0.055, now, 0.025);

    const hybridFreq = 520 + (state.speedKmh / 620) * 2100;
    const hybridActive = (state.throttle > 0.2 || state.brake > 0.2) ? 1 : 0;
    this.hybridOsc.frequency.setTargetAtTime(hybridFreq, now, 0.035);
    this.hybridGain.gain.setTargetAtTime(
      hybridActive * (state.overboostActive ? 0.085 : 0.035),
      now,
      0.035
    );
  }
}

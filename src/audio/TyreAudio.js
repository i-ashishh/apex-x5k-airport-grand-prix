export class TyreAudio {
  constructor(ctx, outputNode) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.ready = false;
  }

  init() {
    if (this.ready) return;
    const ctx = this.ctx;

    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.noiseSrc = ctx.createBufferSource();
    this.noiseSrc.buffer = noiseBuffer;
    this.noiseSrc.loop = true;

    this.bandpass = ctx.createBiquadFilter();
    this.bandpass.type = 'bandpass';
    this.bandpass.frequency.value = 1150;
    this.bandpass.Q.value = 4.5;

    this.gain = ctx.createGain();
    this.gain.gain.value = 0;

    this.noiseSrc.connect(this.bandpass).connect(this.gain).connect(this.outputNode);
    this.noiseSrc.start();
    this.ready = true;
  }

  playCollision(intensity = 0.5) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    g.gain.setValueAtTime(Math.min(0.45, 0.15 + intensity * 0.3), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g).connect(this.outputNode);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  update(state) {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    const slipIntensity =
      state.speedKmh > 18
        ? Math.min(1, Math.max(0, (Math.abs(state.slipAngle) - 0.11) * 4.5) + (state.wheelSpinning ? 0.35 : 0))
        : 0;
    this.gain.gain.setTargetAtTime(slipIntensity * 0.12, now, 0.04);
  }
}

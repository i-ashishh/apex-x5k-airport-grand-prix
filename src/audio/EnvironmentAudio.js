export class EnvironmentAudio {
  constructor(ctx, ambientNode, effectsNode) {
    this.ctx = ctx;
    this.ambientNode = ambientNode;
    this.effectsNode = effectsNode;
    this.ready = false;
    this.aiChannels = [];
  }

  init() {
    if (this.ready) return;
    const ctx = this.ctx;

    // Aerodynamic wind rush noise
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;

    this.windSrc = ctx.createBufferSource();
    this.windSrc.buffer = buf;
    this.windSrc.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 320;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.02;

    this.windSrc.connect(this.windFilter).connect(this.windGain).connect(this.ambientNode);
    this.windSrc.start();

    // 3 positional stereo channels for AI competitor cars passing player
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      if (panner) {
        osc.connect(gain).connect(panner).connect(this.effectsNode);
      } else {
        osc.connect(gain).connect(this.effectsNode);
      }
      osc.start();
      this.aiChannels.push({ osc, panner, gain });
    }

    this.ready = true;
  }

  playCountdownBeep(isGo = false) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.45 : 0.18));
    osc.connect(g).connect(this.effectsNode);
    osc.start(now);
    osc.stop(now + (isGo ? 0.46 : 0.2));
  }

  update(playerState, aiVehicles) {
    if (!this.ready || !playerState) return;
    const now = this.ctx.currentTime;

    // Wind rush scales with speed
    const speedRatio = Math.min(1, playerState.speedKmh / 560);
    this.windFilter.frequency.setTargetAtTime(240 + speedRatio * 1800, now, 0.05);
    this.windGain.gain.setTargetAtTime(0.015 + speedRatio * 0.14, now, 0.05);

    // Positional stereo audio for nearby AI cars
    const cosH = Math.cos(playerState.heading);
    const sinH = Math.sin(playerState.heading);
    const rightX = -sinH;
    const rightZ = cosH;

    for (let i = 0; i < this.aiChannels.length; i++) {
      const ch = this.aiChannels[i];
      const ai = aiVehicles[i];
      if (!ai) {
        ch.gain.gain.setTargetAtTime(0, now, 0.05);
        continue;
      }
      const dx = ai.x - playerState.x;
      const dz = ai.z - playerState.z;
      const dist = Math.hypot(dx, dz);
      const proximity = Math.max(0, 1 - dist / 65);
      const latProj = (dx * rightX + dz * rightZ) / (dist || 1);

      const aiFreq = Math.max(45, (ai.rpm / 60) * 2.15);
      ch.osc.frequency.setTargetAtTime(aiFreq, now, 0.03);
      if (ch.panner) {
        ch.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, latProj)), now, 0.03);
      }
      ch.gain.gain.setTargetAtTime(proximity * proximity * 0.085, now, 0.04);
    }
  }
}

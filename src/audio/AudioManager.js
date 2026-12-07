import { EngineAudio } from './EngineAudio.js';
import { TurboAudio } from './TurboAudio.js';
import { TyreAudio } from './TyreAudio.js';
import { EnvironmentAudio } from './EnvironmentAudio.js';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.muted = false;
    this.volumes = {
      master: 0.80,
      engine: 0.90,
      effects: 0.82,
      ambient: 0.65,
      music: 0.4
    };
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.12;

      this.masterGain = this.ctx.createGain();
      this.engineGain = this.ctx.createGain();
      this.effectsGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();

      this.engineGain.connect(this.compressor);
      this.effectsGain.connect(this.compressor);
      this.ambientGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.engineAudio = new EngineAudio(this.ctx, this.engineGain);
      this.turboAudio = new TurboAudio(this.ctx, this.engineGain);
      this.tyreAudio = new TyreAudio(this.ctx, this.effectsGain);
      this.envAudio = new EnvironmentAudio(this.ctx, this.ambientGain, this.effectsGain);

      this.engineAudio.init();
      this.turboAudio.init();
      this.tyreAudio.init();
      this.envAudio.init();

      this._applyVolumes();
      this.initialized = true;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(channel, value) {
    this.volumes[channel] = Math.max(0, Math.min(1, value));
    this._applyVolumes();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._applyVolumes();
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, now, 0.03);
    this.engineGain.gain.setTargetAtTime(this.volumes.engine, now, 0.03);
    this.effectsGain.gain.setTargetAtTime(this.volumes.effects, now, 0.03);
    this.ambientGain.gain.setTargetAtTime(this.volumes.ambient, now, 0.03);
  }

  playIgnition() {
    if (this.engineAudio) this.engineAudio.playIgnition();
  }

  playCountdownBeep(isGo = false) {
    if (this.envAudio) this.envAudio.playCountdownBeep(isGo);
  }

  playCollision(intensity) {
    if (this.tyreAudio) this.tyreAudio.playCollision(intensity);
  }

  update(playerState, aiVehicles) {
    if (!this.initialized || !playerState) return;
    this.engineAudio.update(playerState);
    this.turboAudio.update(playerState);
    this.tyreAudio.update(playerState);
    this.envAudio.update(playerState, aiVehicles);
  }
}

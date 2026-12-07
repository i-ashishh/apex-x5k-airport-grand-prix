export class SimulationClock {
  constructor(fixedStep = 1 / 120, maxFrameDt = 0.05, maxSubsteps = 8) {
    this.fixedStep = fixedStep;
    this.maxFrameDt = maxFrameDt;
    this.maxSubsteps = maxSubsteps;
    this.accumulator = 0;
    this.elapsedSimTime = 0;
    this.lastTimestamp = null;
    this.paused = false;
    this.timeScale = 1.0;
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsTime = 0;
  }

  reset() {
    this.accumulator = 0;
    this.elapsedSimTime = 0;
    this.lastTimestamp = null;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastTimestamp = null;
    }
  }

  tick(nowMs, stepCallback) {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = nowMs;
      return { frameDt: 0, substeps: 0, alpha: 0 };
    }

    let rawDt = (nowMs - this.lastTimestamp) / 1000;
    this.lastTimestamp = nowMs;

    if (rawDt < 0) rawDt = 0;
    this._fpsFrames++;
    this._fpsTime += rawDt;
    if (this._fpsTime >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTime);
      this._fpsFrames = 0;
      this._fpsTime = 0;
    }

    if (this.paused) {
      return { frameDt: 0, substeps: 0, alpha: 0 };
    }

    const frameDt = Math.min(rawDt, this.maxFrameDt) * this.timeScale;
    this.accumulator += frameDt;

    let substeps = 0;
    while (this.accumulator >= this.fixedStep && substeps < this.maxSubsteps) {
      stepCallback(this.fixedStep, this.elapsedSimTime);
      this.elapsedSimTime += this.fixedStep;
      this.accumulator -= this.fixedStep;
      substeps++;
    }

    if (substeps >= this.maxSubsteps) {
      this.accumulator = 0;
    }

    return {
      frameDt,
      substeps,
      alpha: this.accumulator / this.fixedStep
    };
  }
}

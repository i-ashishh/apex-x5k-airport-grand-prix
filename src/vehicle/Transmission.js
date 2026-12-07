export class Transmission {
  constructor() {
    // 8-speed sequential racing ratios tuned for 5,000+ HP up to 650+ km/h
    this.gearRatios = {
      '-1': -2.85,
      '0': 0,
      '1': 2.95,
      '2': 2.22,
      '3': 1.74,
      '4': 1.40,
      '5': 1.15,
      '6': 0.96,
      '7': 0.81,
      '8': 0.69
    };
    this.finalDrive = 2.65;
    this.efficiency = 0.93;
    this.wheelRadius = 0.36; // metres (18-inch F1-style wheel + slick tyre)
    this.shiftDuration = 0.042; // 42ms seamless sequential shift
  }

  getTotalRatio(gear) {
    const g = this.gearRatios[String(gear)] || 0;
    return g * this.finalDrive;
  }

  upshift(state) {
    if (state.gear < 8 && state.shiftTimer <= 0) {
      state.gear = Math.max(1, state.gear + 1);
      state.shiftTimer = this.shiftDuration;
    }
  }

  downshift(state) {
    if (state.gear > 1 && state.shiftTimer <= 0) {
      state.gear -= 1;
      state.shiftTimer = this.shiftDuration;
      state.downshiftBlip = 1.0;
    }
  }

  step(state, dt, raceActive = true) {
    if (state.shiftTimer > 0) {
      state.shiftTimer = Math.max(0, state.shiftTimer - dt);
    }
    if (state.downshiftBlip > 0) {
      state.downshiftBlip = Math.max(0, state.downshiftBlip - dt * 6.5);
    }

    if (!raceActive) {
      // Stationary on grid: allow revving in gear 1/neutral
      const targetIdle = 3400 + state.throttle * (state.rpmLimit * 0.72 - 3400);
      state.rpm += (targetIdle - state.rpm) * Math.min(1, dt * 10);
      return;
    }

    const ratio = this.getTotalRatio(state.gear);
    const wheelOmega = state.forwardSpeed / this.wheelRadius;
    const coupledRPM = Math.abs(wheelOmega * ratio * (30 / Math.PI));

    // Clutch slip at low speed launch
    const launchSlip = Math.max(0, 1 - Math.abs(state.forwardSpeed) / 28);
    const freeRevRPM = 3400 + state.throttle * (state.rpmLimit * 0.88 - 3400);
    const targetRPM = Math.max(3200, coupledRPM * (1 - launchSlip * 0.45) + freeRevRPM * launchSlip * 0.65);

    state.rpm += (Math.min(state.rpmLimit * 1.01, targetRPM) - state.rpm) * Math.min(1, dt * 24);

    // Automatic sequential shifting
    if (state.autoTransmission && state.gear >= 1 && state.shiftTimer <= 0) {
      if (state.rpm >= state.rpmLimit * 0.945 && state.gear < 8 && state.throttle > 0.25) {
        this.upshift(state);
      } else if (state.rpm < state.rpmLimit * 0.52 && state.gear > 1) {
        // Only downshift if next lower gear stays safely below 86% of RPM limit
        const lowerRatio = this.getTotalRatio(state.gear - 1);
        const predictedRPM = Math.abs(wheelOmega * lowerRatio * (30 / Math.PI));
        if (predictedRPM < state.rpmLimit * 0.84) {
          this.downshift(state);
        }
      }
    }
  }
}

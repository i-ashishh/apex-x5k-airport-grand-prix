export class TyreModel {
  constructor() {
    this.optimalTempC = 95;
    this.basePeakMu = 1.92; // High-grip F1 slick tyre compound
  }

  getTemperatureGripFactor(tempC) {
    const diff = tempC - this.optimalTempC;
    if (diff < -45) return 0.78;
    if (diff < 0) return 0.78 + ((diff + 45) / 45) * 0.22;
    if (diff <= 25) return 1.0 - (diff / 25) * 0.04;
    return Math.max(0.75, 0.96 - ((diff - 25) / 50) * 0.21);
  }

  step(state, normalLoadN, slipAngle, longDemand, dt, enduranceWear = false) {
    // Average tyre temp & wear
    const avgTemp =
      (state.tyreTemps[0] + state.tyreTemps[1] + state.tyreTemps[2] + state.tyreTemps[3]) * 0.25;
    const avgWear =
      (state.tyreWear[0] + state.tyreWear[1] + state.tyreWear[2] + state.tyreWear[3]) * 0.25;

    const tempFactor = this.getTemperatureGripFactor(avgTemp);
    const wearFactor = 0.72 + 0.28 * avgWear;
    const offTrackFactor = state.isOffTrack ? 0.68 : 1.0;

    // Load sensitivity: slicks lose slight mu at extreme vertical load, but total grip still rises strongly
    const loadRatio = Math.max(0.5, normalLoadN / 7800);
    const loadSensitivity = Math.pow(loadRatio, -0.06);

    const peakMu = this.basePeakMu * tempFactor * wearFactor * offTrackFactor * loadSensitivity;
    const maxGripForceN = normalLoadN * peakMu;

    // Lateral slip response (Pacejka-like smooth saturation)
    const absSlip = Math.abs(slipAngle);
    const peakSlipAngle = 0.14; // ~8 deg peak lateral grip
    const normSlip = absSlip / peakSlipAngle;
    const latShape = Math.sin(1.45 * Math.atan(1.35 * normSlip));
    const latSign = slipAngle >= 0 ? 1 : -1;

    // Handbrake reduces rear lateral grip to induce controlled drift/rotation
    const handbrakeFactor = state.handbrake ? 0.58 : 1.0;
    const lateralGripForceN = maxGripForceN * latShape * latSign * handbrakeFactor;

    // Traction / wheelspin / wheel lock detection
    const availLongForceN = Math.sqrt(
      Math.max(0, maxGripForceN * maxGripForceN - lateralGripForceN * lateralGripForceN * 0.45)
    );

    state.wheelSpinning = longDemand > availLongForceN * 1.04 && state.throttle > 0.35;
    state.wheelLock = longDemand < -availLongForceN * 1.05 && state.brake > 0.45 && !state.absEnabled;

    // Update tyre temperatures & wear
    const slipWork = Math.min(1.8, absSlip * 4.5 + (state.wheelSpinning ? 0.5 : 0) + (state.wheelLock ? 0.7 : 0));
    const speedCooling = Math.min(0.9, state.forwardSpeed * 0.004);
    const targetTemp = 72 + slipWork * 28 + Math.min(22, state.speedKmh * 0.04) - speedCooling * 8;

    for (let i = 0; i < 4; i++) {
      const cornerLoad = i >= 2 && state.throttle > 0.5 ? 1.08 : i < 2 && state.brake > 0.5 ? 1.1 : 1.0;
      state.tyreTemps[i] += (targetTemp * cornerLoad - state.tyreTemps[i]) * Math.min(1, dt * 0.55);
      state.tyreTemps[i] = Math.max(40, Math.min(145, state.tyreTemps[i]));

      if (enduranceWear && state.speedKmh > 10) {
        const wearRate = (0.00045 + slipWork * 0.0018) * dt;
        state.tyreWear[i] = Math.max(0.2, state.tyreWear[i] - wearRate);
      }
    }

    return {
      peakMu,
      maxGripForceN,
      availLongForceN,
      lateralGripForceN
    };
  }
}

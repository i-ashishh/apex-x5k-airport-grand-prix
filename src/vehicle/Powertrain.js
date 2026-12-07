import { POWER_MODES } from './VehicleState.js';

export class Powertrain {
  constructor() {
    this.idleRPM = 3200;
    this.peakTorqueRPM = 10800;
  }

  /**
   * Returns normalized combustion torque factor [0..1] across RPM
   */
  getTorqueCurveFactor(rpm, rpmLimit) {
    const norm = Math.max(0, Math.min(1.05, rpm / rpmLimit));
    if (norm < 0.22) {
      return 0.52 + (norm / 0.22) * 0.24;
    }
    if (norm <= 0.78) {
      const t = (norm - 0.22) / 0.56;
      return 0.76 + Math.sin(t * Math.PI * 0.5) * 0.24;
    }
    // High-RPM top-end hold with gentle taper near limiter
    const t = (norm - 0.78) / 0.22;
    return Math.max(0.72, 1.0 - t * 0.14);
  }

  step(state, dt) {
    const mode = POWER_MODES[state.powerMode] || POWER_MODES.STANDARD;
    const isUnleashed = state.powerMode === 'UNLEASHED' || state.overboostActive;

    // Effective target HP respects configurable maxPowerCapHP (finite, max 10,000 HP)
    let targetHP = mode.targetHP;
    if (state.overboostActive && state.powerMode !== 'UNLEASHED') {
      targetHP = Math.min(state.maxPowerCapHP, mode.targetHP * 1.45);
    }
    if (state.powerMode === 'UNLEASHED') {
      targetHP = state.maxPowerCapHP;
    }
    targetHP = Math.max(1500, Math.min(10000, targetHP));

    // Apply throttle mapping
    const rawThrottle = Math.max(0, Math.min(1, state.throttle));
    const shapedThrottle = Math.pow(rawThrottle, mode.throttleExponent);

    // Turbocharger spool & boost pressure
    const rpmFactor = Math.max(0.15, Math.min(1, state.rpm / state.rpmLimit));
    const targetBoost =
      (shapedThrottle * rpmFactor + mode.antiLag * (1 - shapedThrottle) * 0.45) *
      mode.boostTargetBar *
      state.turboBoostConfig;

    const prevBoost = state.boostBar;
    const spoolRate = shapedThrottle > 0.1 ? 6.5 : 4.2;
    state.boostBar += (targetBoost - state.boostBar) * Math.min(1, spoolRate * dt);

    // Wastegate blowoff spike on sharp throttle lift
    if (prevBoost > 2.0 && rawThrottle < 0.15) {
      state.wastegateBlowoff = Math.min(1, state.wastegateBlowoff + (prevBoost - state.boostBar) * 0.8);
    } else {
      state.wastegateBlowoff = Math.max(0, state.wastegateBlowoff - dt * 3.5);
    }

    // Hybrid electric boost (unlimited in UNLEASHED, otherwise self-regenerating under braking)
    if (isUnleashed) {
      state.hybridLevel = 1.0;
    } else {
      if (state.brake > 0.15 && state.forwardSpeed > 15) {
        state.hybridLevel = Math.min(1.0, state.hybridLevel + dt * 0.28 * state.brake);
      } else if (shapedThrottle > 0.3) {
        // Gentle discharge, never runs completely dry in competition
        state.hybridLevel = Math.max(0.35, state.hybridLevel - dt * 0.03 * shapedThrottle);
      }
    }

    // Rev limiter cut
    if (state.rpm >= state.rpmLimit * 0.992) {
      state.revLimiterActive = true;
    } else if (state.rpm < state.rpmLimit * 0.965) {
      state.revLimiterActive = false;
    }

    // Shift indicator at 93% RPM limit
    state.shiftIndicator = state.rpm >= state.rpmLimit * 0.92;

    // Calculate instantaneous engine power & torque
    const curve = this.getTorqueCurveFactor(state.rpm, state.rpmLimit);
    const boostNorm = Math.max(0.35, state.boostBar / (mode.boostTargetBar || 3.4));
    const hybridShare = 0.24 * state.hybridAssistConfig * state.hybridLevel;
    const iceShare = 0.76 * curve * (0.45 + 0.55 * boostNorm);

    const conditionFactor = 0.7 + 0.3 * state.engineCondition;
    const shiftCut = state.shiftTimer > 0 ? 0.08 : 1.0;
    const limiterCut = state.revLimiterActive ? 0.18 : 1.0;

    const effectiveThrottle = Math.max(shapedThrottle, state.downshiftBlip * 0.65);
    const deliveredHP =
      targetHP *
      effectiveThrottle *
      (iceShare + hybridShare) *
      conditionFactor *
      shiftCut *
      limiterCut;

    // Engine braking torque when throttle is closed
    const omega = Math.max(200, (state.rpm * Math.PI) / 30);
    let torqueNm = 0;
    if (effectiveThrottle > 0.02) {
      const watts = deliveredHP * 745.7;
      torqueNm = watts / omega;
    } else {
      // Engine braking proportional to RPM
      torqueNm = -(140 + 420 * (state.rpm / state.rpmLimit));
    }

    state.engineOutputHP = Math.max(0, deliveredHP);
    state.engineTorqueNm = torqueNm;

    // Thermal & oil pressure simulation
    const thermalLoad = (deliveredHP / 10000) * 32 + (state.rpm / state.rpmLimit) * 14;
    const cooling = 12 + Math.min(35, state.forwardSpeed * 0.22);
    const targetTemp = 86 + thermalLoad - cooling * 0.35;
    state.engineTempC += (targetTemp - state.engineTempC) * Math.min(1, dt * 0.45);
    state.oilPressureBar = 3.2 + (state.rpm / state.rpmLimit) * 4.6;
  }
}

export class AINavigation {
  /**
   * Computes steering angle input [-1..1] and required braking/throttle target
   */
  computeGuidance(state, trackNav, targetLateralOffset, profile, difficulty) {
    const speed = Math.max(0, state.forwardSpeed);
    const lookaheadDist = Math.max(22, Math.min(95, 18 + speed * 0.62));
    const targetPt = trackNav.getPointAtDistance(state.trackS + lookaheadDist);

    const clampedLat = Math.max(
      -(targetPt.halfWidth - 2.6),
      Math.min(targetPt.halfWidth - 2.6, targetLateralOffset)
    );

    const aimX = targetPt.x + targetPt.nx * clampedLat;
    const aimZ = targetPt.z + targetPt.nz * clampedLat;

    const dx = aimX - state.x;
    const dz = aimZ - state.z;
    const desiredHeading = Math.atan2(dz, dx);

    let headingError = desiredHeading - state.heading;
    while (headingError > Math.PI) headingError -= Math.PI * 2;
    while (headingError < -Math.PI) headingError += Math.PI * 2;

    // Normalize steering relative to speed-sensitive steer authority
    const steerGain = speed > 65 ? 2.1 : 1.75;
    const steerInput = Math.max(-1, Math.min(1, headingError * steerGain));

    // Multi-horizon braking point estimation
    const gripScale = difficulty.cornerSpeedScale * profile.cornerRiskFactor;
    let minTargetSpeed = 220;
    const scanSteps = [25, 55, 95, 145, 210, 280, 350];

    // Assume realistic high-downforce braking deceleration (~26 to 34 m/s^2)
    const estBrakeDecel = (25.0 + Math.min(12, speed * 0.08)) / (difficulty.brakeMargin * profile.brakeLateFactor);

    for (const d of scanSteps) {
      const cornerSpeed = trackNav.getRecommendedCornerSpeed(state.trackS + d, gripScale);
      if (cornerSpeed < speed) {
        // Required speed right now to decelerate cleanly to cornerSpeed in distance d
        const maxSafeNow = Math.sqrt(Math.max(0, cornerSpeed * cornerSpeed + 2 * estBrakeDecel * Math.max(8, d - 12)));
        if (maxSafeNow < minTargetSpeed) {
          minTargetSpeed = maxSafeNow;
        }
      }
    }

    // Immediate corner check
    const hereSpeed = trackNav.getRecommendedCornerSpeed(state.trackS + 14, gripScale);
    if (hereSpeed < minTargetSpeed) minTargetSpeed = hereSpeed;

    let throttle = difficulty.throttleCap;
    let brake = 0;

    const overspeed = speed - minTargetSpeed;
    if (overspeed > 3.5) {
      throttle = 0;
      brake = Math.min(1, overspeed / 18);
    } else if (overspeed > 0.5) {
      throttle = Math.max(0.15, difficulty.throttleCap * (1 - overspeed / 4.5));
      brake = 0;
    }

    // Reduce throttle if car is drifting excessively
    if (Math.abs(state.slipAngle) > 0.19) {
      throttle *= 0.65;
    }

    return {
      steerInput,
      throttle,
      brake,
      targetSpeed: minTargetSpeed
    };
  }
}

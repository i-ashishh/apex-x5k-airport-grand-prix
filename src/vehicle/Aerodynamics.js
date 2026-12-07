export class Aerodynamics {
  constructor() {
    this.airDensity = 1.225; // kg/m^3
    this.frontalArea = 1.48; // m^2
    this.baseCd = 0.72; // open-wheel high-downforce Cd
    this.frontWingCl = 1.15;
    this.rearWingCl = 1.45;
    this.underfloorCl = 2.15; // Venturi ground effect
  }

  step(state, dt) {
    const v = Math.max(0, state.forwardSpeed);
    const q = 0.5 * this.airDensity * v * v;

    // Active rear wing:
    // - Airbrake deploys under heavy braking (> 0.45) at high speed (> 35 m/s)
    // - DRS deploys at high speed (> 60 m/s) with high throttle and low steering
    state.airbrakeActive = state.brake > 0.45 && v > 35;
    state.drsActive =
      !state.airbrakeActive &&
      v > 60 &&
      state.throttle > 0.85 &&
      Math.abs(state.steerInput) < 0.14;

    const drsDragFactor = state.drsActive ? 0.76 : 1.0;
    const drsRearDownforceFactor = state.drsActive ? 0.58 : 1.0;
    const airbrakeDragAdd = state.airbrakeActive ? 0.52 : 0.0;
    const airbrakeDownforceAdd = state.airbrakeActive ? 0.35 : 0.0;

    // Slipstream drafting behind another car reduces drag up to 26%
    const slipstreamDragFactor = 1.0 - state.slipstreamFactor * 0.26;
    const aeroIntegrity = 1.0 - state.aeroDamage * 0.35;

    const effectiveCd = (this.baseCd * drsDragFactor + airbrakeDragAdd) * slipstreamDragFactor;
    const dragN = q * this.frontalArea * effectiveCd;

    const rideHeightFactor = Math.max(0.75, 1.12 - state.rideHeight * 3.0);
    const frontDownforceN = q * this.frontalArea * this.frontWingCl * aeroIntegrity;
    const rearDownforceN =
      q *
      this.frontalArea *
      (this.rearWingCl * drsRearDownforceFactor + airbrakeDownforceAdd) *
      aeroIntegrity;
    const underfloorDownforceN =
      q * this.frontalArea * this.underfloorCl * rideHeightFactor * (1.0 - state.slipstreamFactor * 0.08);

    const totalDownforceN = frontDownforceN + rearDownforceN + underfloorDownforceN;

    state.dragN = dragN;
    state.downforceN = totalDownforceN;

    return {
      dragN,
      frontDownforceN,
      rearDownforceN,
      underfloorDownforceN,
      totalDownforceN
    };
  }
}

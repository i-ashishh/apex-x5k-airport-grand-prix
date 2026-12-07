export class Suspension {
  constructor() {
    this.baseRideHeight = 0.045; // 45mm static F1-style ground clearance
  }

  step(state, longAccel, latAccel, downforceN, dt) {
    // Pitch: positive = nose up (squat), negative = nose down (dive)
    const targetPitch = Math.max(-0.032, Math.min(0.028, longAccel * 0.00075));
    // Roll: positive = lean right
    const targetRoll = Math.max(-0.045, Math.min(0.045, latAccel * 0.0011));

    const stiff = Math.min(1, dt * 14);
    state.pitch += (targetPitch - state.pitch) * stiff;
    state.roll += (targetRoll - state.roll) * stiff;

    // Aero compression lowers ride height smoothly at high speed
    const aeroCompression = Math.min(0.022, (downforceN / 28000) * 0.02);
    state.rideHeight = Math.max(0.018, this.baseRideHeight - aeroCompression);

    // Per-wheel visual travel (FL, FR, RL, RR)
    const pitchComp = state.pitch * 0.65;
    const rollComp = state.roll * 0.55;
    state.suspensionTravel[0] = -aeroCompression + pitchComp - rollComp; // FL
    state.suspensionTravel[1] = -aeroCompression + pitchComp + rollComp; // FR
    state.suspensionTravel[2] = -aeroCompression - pitchComp - rollComp; // RL
    state.suspensionTravel[3] = -aeroCompression - pitchComp + rollComp; // RR
  }
}

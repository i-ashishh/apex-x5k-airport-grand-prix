export class CheckpointManager {
  constructor(trackNav) {
    this.trackNav = trackNav;
    this.count = trackNav.checkpoints.length;
  }

  update(state) {
    const cp = this.trackNav.checkpoints[state.nextCheckpoint];
    if (!cp) return { crossedStartFinish: false };

    const dx = state.x - cp.x;
    const dz = state.z - cp.z;
    const dist = Math.hypot(dx, dz);

    // Generous checkpoint gate radius covering full track + runoff
    const gateRadius = cp.halfWidth + 14;
    if (dist <= gateRadius) {
      const prevCp = state.nextCheckpoint;
      state.checkpointsPassed += 1;
      state.nextCheckpoint = (state.nextCheckpoint + 1) % this.count;
      return {
        passedCheckpoint: prevCp,
        crossedStartFinish: prevCp === 0
      };
    }

    return { crossedStartFinish: false };
  }
}

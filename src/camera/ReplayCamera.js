export class ReplayCamera {
  constructor() {
    this.anchorX = 40;
    this.anchorY = 7.5;
    this.anchorZ = -26;
    this.lastTrackIndex = -999;
  }

  update(camera, state, trackNav, dt) {
    // Pick a fresh trackside tripod ahead of the car whenever car moves > 160m away
    const dist = Math.hypot(state.x - this.anchorX, state.z - this.anchorZ);
    if (dist > 175 || Math.abs(state.trackIndex - this.lastTrackIndex) > 50) {
      const aheadPt = trackNav.getPointAtDistance(state.trackS + 85);
      const side = (Math.floor(state.trackS / 150) % 2 === 0) ? 1 : -1;
      const offset = aheadPt.halfWidth + 14;
      this.anchorX = aheadPt.x + aheadPt.nx * offset * side;
      this.anchorZ = aheadPt.z + aheadPt.nz * offset * side;
      this.anchorY = 5.5 + (Math.floor(state.trackS) % 5);
      this.lastTrackIndex = state.trackIndex;
    }

    camera.position.set(this.anchorX, this.anchorY, this.anchorZ);
    camera.lookAt(state.x, state.y + 0.6, state.z);

    // Telephoto zoom as car passes
    const targetFov = Math.max(28, Math.min(58, 62 - dist * 0.16));
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
  }
}

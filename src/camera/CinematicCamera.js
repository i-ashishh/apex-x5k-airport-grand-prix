export class CinematicCamera {
  constructor() {
    this.angle = 0;
  }

  update(camera, state, dt) {
    this.angle += dt * 0.38;
    const radius = 11.5;
    const camX = state.x + Math.cos(this.angle + state.heading) * radius;
    const camZ = state.z + Math.sin(this.angle + state.heading) * radius;
    const camY = 3.2 + Math.sin(this.angle * 1.7) * 1.1;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(state.x, state.y + 0.65, state.z);
    camera.fov += (55 - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }
}

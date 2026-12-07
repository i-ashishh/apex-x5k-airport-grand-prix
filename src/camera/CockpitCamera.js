export class CockpitCamera {
  update(camera, state, dt) {
    const cosH = Math.cos(state.heading);
    const sinH = Math.sin(state.heading);

    // Positioned inside driver helmet eyeline behind Halo stem & above steering wheel
    const eyeForward = 0.08;
    const eyeHeight = 0.92;
    const speedRatio = Math.min(1, state.speedKmh / 550);
    const shakeY = (Math.random() - 0.5) * speedRatio * 0.014;

    camera.position.set(
      state.x + cosH * eyeForward,
      state.y + eyeHeight + shakeY - state.pitch * 0.8,
      state.z + sinH * eyeForward
    );

    const lookAhead = 35;
    const steerLook = state.steerAngle * 6.5;
    const rightX = -sinH;
    const rightZ = cosH;

    camera.lookAt(
      state.x + cosH * lookAhead + rightX * steerLook,
      state.y + 0.72 + state.pitch * 2.5,
      state.z + sinH * lookAhead + rightZ * steerLook
    );

    const targetFov = 72 + speedRatio * 14;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
  }
}

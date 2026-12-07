export class VehicleAnimation {
  update(visual, state, dt) {
    if (!visual || !state) return;

    visual.root.position.set(state.x, state.y, state.z);
    visual.root.rotation.y = -state.heading;

    visual.chassis.rotation.z = state.pitch;
    visual.chassis.rotation.x = state.roll;
    visual.chassis.position.y = -(0.045 - state.rideHeight);

    if (visual.steeringWheel) {
      visual.steeringWheel.rotation.x = -state.steerAngle * 2.2;
    }

    for (let i = 0; i < visual.wheels.length; i++) {
      const w = visual.wheels[i];
      if (w.front) {
        w.steerPivot.rotation.y = -state.steerAngle;
      }
      w.spinGroup.rotation.z = -state.wheelRotation;
      const travel = state.suspensionTravel[i] || 0;
      w.steerPivot.position.y = w.baseY - travel * 0.5;
    }

    if (visual.rearWingFlap) {
      let targetFlap = 0.38;
      if (state.airbrakeActive) targetFlap = 0.95;
      else if (state.drsActive) targetFlap = 0.04;
      visual.rearWingFlap.rotation.z += (targetFlap - visual.rearWingFlap.rotation.z) * Math.min(1, dt * 14);
    }

    if (visual.brakeDiscs) {
      for (let i = 0; i < visual.brakeDiscs.length; i++) {
        const temp = state.brakeTemps[i] || 180;
        const glow = temp > 400 ? Math.min(1.2, (temp - 400) / 520) : 0;
        visual.brakeDiscs[i].material.emissiveIntensity = glow;
      }
    }

    if (visual.exhaustMat) {
      const boostGlow = state.overboostActive || state.powerMode === 'UNLEASHED' ? 1.15 : 0.0;
      visual.exhaustMat.emissiveIntensity = 0.16 + state.throttle * 0.6 + boostGlow;
    }

    if (visual.flameMat && visual.flameCones) {
      const showFlame = (state.overboostActive || state.powerMode === 'UNLEASHED' || state.downshiftBlip > 0.3) && state.throttle > 0.5;
      visual.flameMat.opacity = showFlame ? 0.55 + Math.random() * 0.35 : 0;
      const scale = showFlame ? 0.85 + Math.random() * 0.5 : 0.1;
      for (const cone of visual.flameCones) {
        cone.scale.set(1, scale, 1);
      }
    }
  }
}

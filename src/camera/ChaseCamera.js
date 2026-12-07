import * as THREE from 'three';

export const CAMERA_MODES = [
  { id: 'CHASE', label: '3RD PERSON CHASE' },
  { id: 'CLOSE_CHASE', label: 'CLOSE CHASE' },
  { id: 'NOSE', label: 'NOSE CAM' },
  { id: 'COCKPIT', label: 'COCKPIT CAM' },
  { id: 'FRONT_FACING', label: 'FRONT FACING' },
  { id: 'REAR_FACING', label: 'REAR FACING' },
  { id: 'CINEMATIC', label: 'CINEMATIC BROADCAST' },
  { id: 'REPLAY', label: 'TRACKSIDE REPLAY' }
];

export class ChaseCamera {
  constructor() {
    this.currentPos = new THREE.Vector3(-40, 5, 0);
    this.currentLook = new THREE.Vector3(0, 1, 0);
    this.initialized = false;
  }

  reset(state) {
    this.initialized = false;
    if (state) {
      const cosH = Math.cos(state.heading);
      const sinH = Math.sin(state.heading);
      this.currentPos.set(state.x - cosH * 8, 2.8, state.z - sinH * 8);
      this.currentLook.set(state.x + cosH * 10, 0.9, state.z + sinH * 10);
    }
  }

  update(camera, state, modeId, dt) {
    const cosH = Math.cos(state.heading);
    const sinH = Math.sin(state.heading);
    const rightX = -sinH;
    const rightZ = cosH;

    let distBack = 7.4;
    let height = 2.45;
    let lookAhead = 14;
    let lookHeight = 0.85;
    let fovBase = 64;

    if (modeId === 'CLOSE_CHASE') {
      distBack = 5.1;
      height = 1.75;
      lookAhead = 16;
      lookHeight = 0.72;
      fovBase = 68;
    } else if (modeId === 'NOSE') {
      distBack = -2.35;
      height = 0.68;
      lookAhead = 28;
      lookHeight = 0.55;
      fovBase = 74;
    } else if (modeId === 'FRONT_FACING') {
      distBack = -5.6;
      height = 1.45;
      lookAhead = -2.0;
      lookHeight = 0.65;
      fovBase = 62;
    } else if (modeId === 'REAR_FACING') {
      distBack = -1.2;
      height = 1.25;
      lookAhead = -24;
      lookHeight = 0.75;
      fovBase = 66;
    }

    // Restrained high-speed shake & cornering lateral lag
    const speedRatio = Math.min(1, state.speedKmh / 550);
    const shakeAmp = speedRatio * 0.025 * (modeId === 'NOSE' ? 0.4 : 1.0);
    const shakeX = (Math.random() - 0.5) * shakeAmp;
    const shakeY = (Math.random() - 0.5) * shakeAmp;
    const cornerOffset = -state.roll * 9.0;

    const targetX = state.x - cosH * distBack + rightX * cornerOffset + shakeX;
    const targetY = Math.max(0.45, state.y + height - state.pitch * 3.5 + shakeY);
    const targetZ = state.z - sinH * distBack + rightZ * cornerOffset;

    const lx = state.x + cosH * lookAhead;
    const ly = state.y + lookHeight + state.pitch * 4.0;
    const lz = state.z + sinH * lookAhead;

    if (!this.initialized || modeId === 'NOSE' || modeId === 'FRONT_FACING' || modeId === 'REAR_FACING') {
      this.currentPos.set(targetX, targetY, targetZ);
      this.currentLook.set(lx, ly, lz);
      this.initialized = true;
    } else {
      const followRate = Math.min(1, dt * 13);
      this.currentPos.lerp(new THREE.Vector3(targetX, targetY, targetZ), followRate);
      this.currentLook.lerp(new THREE.Vector3(lx, ly, lz), Math.min(1, dt * 18));
    }

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    // Speed-responsive FOV
    const targetFov = fovBase + speedRatio * 20 + (state.overboostActive ? 4 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
  }
}

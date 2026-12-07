import * as THREE from 'three';

export class Smoke {
  constructor(scene, maxParticles = 140) {
    this.maxParticles = maxParticles;
    this.enabled = true;
    this.particles = [];
    this.cursor = 0;

    const geo = new THREE.SphereGeometry(0.32, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd0d7e2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.dummy = new THREE.Object3D();
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({ active: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.7, scale: 0 });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.set(0.01, 0.01, 0.01);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    scene.add(this.mesh);
  }

  emit(x, y, z, vx = 0, vz = 0) {
    if (!this.enabled) return;
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxParticles;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.3;
    p.y = y;
    p.z = z + (Math.random() - 0.5) * 0.3;
    p.vx = vx * 0.15 + (Math.random() - 0.5) * 1.4;
    p.vy = 0.9 + Math.random() * 1.1;
    p.vz = vz * 0.15 + (Math.random() - 0.5) * 1.4;
    p.age = 0;
    p.life = 0.55 + Math.random() * 0.35;
    p.scale = 0.7;
  }

  update(vehicles, dt) {
    if (this.enabled) {
      for (const v of vehicles) {
        if (v.wheelSpinning || v.wheelLock || Math.abs(v.slipAngle) > 0.15 || v.isOffTrack) {
          if (Math.random() < 0.55) {
            const cosH = Math.cos(v.heading);
            const sinH = Math.sin(v.heading);
            for (const side of [-0.9, 0.9]) {
              const wx = v.x - cosH * 1.72 - sinH * side;
              const wz = v.z - sinH * 1.72 + cosH * side;
              this.emit(wx, 0.18, wz, v.vx, v.vz);
            }
          }
        }
      }
    }

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.set(0.01, 0.01, 0.01);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = p.age / p.life;
      const s = p.scale * (1 + t * 2.8) * (1 - t * 0.45);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

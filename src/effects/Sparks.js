import * as THREE from 'three';

export class Sparks {
  constructor(scene, maxParticles = 90) {
    this.maxParticles = maxParticles;
    this.enabled = true;
    this.particles = [];
    this.cursor = 0;

    const geo = new THREE.BoxGeometry(0.18, 0.05, 0.05);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.dummy = new THREE.Object3D();
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({ active: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.35 });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.set(0.01, 0.01, 0.01);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    scene.add(this.mesh);
  }

  emitBurst(x, y, z, count = 12) {
    if (!this.enabled) return;
    for (let k = 0; k < count; k++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.maxParticles;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = (Math.random() - 0.5) * 24;
      p.vy = 2 + Math.random() * 8;
      p.vz = (Math.random() - 0.5) * 24;
      p.age = 0;
      p.life = 0.25 + Math.random() * 0.25;
    }
  }

  update(dt) {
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
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const s = 1 - p.age / p.life;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.age * 10, p.age * 14, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

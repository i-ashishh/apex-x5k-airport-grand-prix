export class CollisionSystem {
  constructor(damageSystem) {
    this.damageSystem = damageSystem;
    this.carRadius = 1.65; // Effective collision radius (half-width ~1.0m, length ~5.3m)
  }

  /**
   * Resolves car-to-car collisions and updates slipstream drafting factors
   * Returns list of collision events { x, z, intensity, carA, carB }
   */
  step(vehicles, trackNav) {
    const events = [];
    const n = vehicles.length;

    // Reset slipstream
    for (let i = 0; i < n; i++) {
      vehicles[i].slipstreamFactor = 0;
    }

    for (let i = 0; i < n; i++) {
      const a = vehicles[i];
      for (let j = i + 1; j < n; j++) {
        const b = vehicles[j];

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);

        // Slipstream drafting check (up to 38m behind another car in similar heading)
        if (dist > 3.5 && dist < 38) {
          this._checkSlipstream(a, b, dx, dz, dist);
          this._checkSlipstream(b, a, -dx, -dz, dist);
        }

        // Elliptical / dual-sphere car body collision check (front + rear axle spheres)
        const minSep = this.carRadius * 2;
        if (dist < minSep && dist > 0.0001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minSep - dist;

          // Separate cars equally
          a.x -= nx * overlap * 0.52;
          a.z -= nz * overlap * 0.52;
          b.x += nx * overlap * 0.52;
          b.z += nz * overlap * 0.52;

          // Relative velocity along collision normal
          const rvx = b.vx - a.vx;
          const rvz = b.vz - a.vz;
          const relNormalVel = rvx * nx + rvz * nz;

          if (relNormalVel < 0) {
            const restitution = 0.35;
            const impulse = -(1 + restitution) * relNormalVel * 0.5;
            a.vx -= impulse * nx;
            a.vz -= impulse * nz;
            b.vx += impulse * nx;
            b.vz += impulse * nz;

            const impactSpeed = Math.abs(relNormalVel);
            if (impactSpeed > 4.0) {
              this.damageSystem.applyImpact(a, impactSpeed * 0.7);
              this.damageSystem.applyImpact(b, impactSpeed * 0.7);
              events.push({
                x: (a.x + b.x) * 0.5,
                z: (a.z + b.z) * 0.5,
                intensity: Math.min(1, impactSpeed / 35),
                carA: a.number,
                carB: b.number
              });
            }
          }
        }
      }
    }

    return events;
  }

  _checkSlipstream(chaser, leader, dx, dz, dist) {
    if (chaser.forwardSpeed < 30) return;
    const cosH = Math.cos(chaser.heading);
    const sinH = Math.sin(chaser.heading);
    const forwardProj = (dx * cosH + dz * sinH) / dist;
    if (forwardProj > 0.92) {
      const strength = Math.max(0, 1 - (dist - 4) / 34) * ((forwardProj - 0.92) / 0.08);
      chaser.slipstreamFactor = Math.max(chaser.slipstreamFactor, Math.min(1, strength));
    }
  }
}

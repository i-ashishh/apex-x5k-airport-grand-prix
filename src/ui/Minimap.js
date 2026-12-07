export class Minimap {
  constructor(trackNav) {
    this.trackNav = trackNav;
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.bounds = this._computeBounds();
  }

  _computeBounds() {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const s of this.trackNav.samples) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.z < minZ) minZ = s.z;
      if (s.z > maxZ) maxZ = s.z;
    }
    return { minX, maxX, minZ, maxZ };
  }

  _toMap(x, z, w, h) {
    const pad = 16;
    const spanX = this.bounds.maxX - this.bounds.minX || 1;
    const spanZ = this.bounds.maxZ - this.bounds.minZ || 1;
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
    const ox = (w - spanX * scale) * 0.5;
    const oy = (h - spanZ * scale) * 0.5;
    return {
      mx: ox + (x - this.bounds.minX) * scale,
      my: oy + (z - this.bounds.minZ) * scale
    };
  }

  render(vehicles) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Track outline
    ctx.beginPath();
    for (let i = 0; i < this.trackNav.sampleCount; i += 4) {
      const s = this.trackNav.getSample(i);
      const { mx, my } = this._toMap(s.x, s.z, w, h);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Sector boundary ticks
    for (const sec of this.trackNav.sectors) {
      const pt = this.trackNav.getPointAtFraction(sec.startFrac);
      const { mx, my } = this._toMap(pt.x, pt.z, w, h);
      ctx.fillStyle = sec.id === 0 ? '#ffffff' : 'rgba(255,210,80,0.8)';
      ctx.beginPath();
      ctx.arc(mx, my, sec.id === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Checkpoints (subtle dots)
    for (const cp of this.trackNav.checkpoints) {
      const { mx, my } = this._toMap(cp.x, cp.z, w, h);
      ctx.fillStyle = 'rgba(0, 229, 255, 0.35)';
      ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    }

    // Cars (AI first, Player on top)
    const ordered = [...vehicles].sort((a, b) => (a.isPlayer ? 1 : -1));
    for (const v of ordered) {
      const { mx, my } = this._toMap(v.x, v.z, w, h);
      ctx.fillStyle = v.livery.accent;
      ctx.beginPath();
      ctx.arc(mx, my, v.isPlayer ? 5.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      if (v.isPlayer) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
}

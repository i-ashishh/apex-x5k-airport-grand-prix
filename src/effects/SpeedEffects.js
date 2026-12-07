export class SpeedEffects {
  constructor() {
    this.enabled = true;
    this.canvas = document.getElementById('speed-lines-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.lines = Array.from({ length: 42 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.35 + Math.random() * 0.5,
      len: 0.08 + Math.random() * 0.16,
      speed: 0.7 + Math.random() * 1.1
    }));
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled && this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  resize(w, h) {
    if (!this.canvas) return;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  update(speedKmh, overboostActive, dt) {
    if (!this.ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    if (!this.enabled || speedKmh < 240) return;

    const intensity = Math.min(1, (speedKmh - 240) / 340);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(cx, cy);

    this.ctx.lineWidth = overboostActive ? 2.2 : 1.5;
    for (const l of this.lines) {
      l.dist += dt * l.speed * (0.8 + intensity * 1.8);
      if (l.dist > 1.1) {
        l.dist = 0.45 + Math.random() * 0.25;
        l.angle = Math.random() * Math.PI * 2;
      }
      const r1 = l.dist * maxR;
      const r2 = (l.dist + l.len * intensity) * maxR;
      const alpha = intensity * (overboostActive ? 0.34 : 0.2) * (1 - Math.abs(l.dist - 0.8));
      if (alpha <= 0.01) continue;

      this.ctx.strokeStyle = overboostActive
        ? `rgba(0, 229, 255, ${alpha.toFixed(3)})`
        : `rgba(230, 244, 255, ${alpha.toFixed(3)})`;
      this.ctx.beginPath();
      this.ctx.moveTo(cx + Math.cos(l.angle) * r1, cy + Math.sin(l.angle) * r1);
      this.ctx.lineTo(cx + Math.cos(l.angle) * r2, cy + Math.sin(l.angle) * r2);
      this.ctx.stroke();
    }
  }
}

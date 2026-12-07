/**
 * APEX INTERNATIONAL SPEEDPORT — Ultra-Wide, Smooth High-Speed 6,000m Airport Circuit
 * 1 world unit = 1 metre.
 * Main Runway: 64m wide racing surface (+28m runoff = 92m barrier-to-barrier), 4,000m total tarmac.
 * Fewer, wider, high-speed sweeping turns for uninterrupted extreme-speed racing.
 */
export class TrackNavigation {
  constructor() {
    this.controlPoints = [
      // Sector 1: Ultra-Wide Main Runway Blast (x = 0 -> +1850, 64m wide)
      { x: 0, z: 0, w: 64 },
      { x: 460, z: 0, w: 64 },
      { x: 920, z: 0, w: 64 },
      { x: 1380, z: 0, w: 64 },
      { x: 1850, z: 0, w: 60 },

      // Sector 2: Wide-Radius East Runway Sweeper (smooth high-speed arc, 48m wide)
      { x: 2140, z: 65, w: 50 },
      { x: 2240, z: 220, w: 46 },
      { x: 2080, z: 380, w: 46 },
      { x: 1760, z: 440, w: 46 },

      // Sector 3: Smooth Terminal Flow (fewer turns, wide sweeping bends, 44m wide)
      { x: 1360, z: 480, w: 44 },
      { x: 960, z: 580, w: 44 },
      { x: 560, z: 620, w: 46 },

      // Sector 4: Giant Hangar Sweeper (long flat-out/high-speed arc, 48m wide)
      { x: 120, z: 640, w: 48 },
      { x: -340, z: 580, w: 48 },
      { x: -740, z: 430, w: 46 },

      // Sector 5: Smooth Taxiway Return Arc (46m wide)
      { x: -960, z: 210, w: 46 },
      { x: -880, z: 25, w: 52 },

      // Sector 6: Final Runway Straight (rejoins 64m Main Runway to Start/Finish)
      { x: -560, z: 0, w: 62 },
      { x: -280, z: 0, w: 64 }
    ];

    this.sectors = [
      { id: 0, name: 'SECTOR 1: MAIN RUNWAY BLAST', shortName: 'S1 RUNWAY', startFrac: 0.0, endFrac: 0.30 },
      { id: 1, name: 'SECTOR 2: EAST RUNWAY SWEEPER', shortName: 'S2 EAST ARC', startFrac: 0.30, endFrac: 0.45 },
      { id: 2, name: 'SECTOR 3: TERMINAL FLOW', shortName: 'S3 TERMINAL', startFrac: 0.45, endFrac: 0.62 },
      { id: 3, name: 'SECTOR 4: HANGAR SWEEPER', shortName: 'S4 HANGARS', startFrac: 0.62, endFrac: 0.79 },
      { id: 4, name: 'SECTOR 5: TAXIWAY RETURN', shortName: 'S5 TAXIWAY', startFrac: 0.79, endFrac: 0.90 },
      { id: 5, name: 'SECTOR 6: FINAL STRAIGHT', shortName: 'S6 FINAL', startFrac: 0.90, endFrac: 1.0 }
    ];

    this.samples = [];
    this.totalLength = 0;
    this.sampleCount = 1200;
    this.checkpoints = [];
    this._buildSplineLUT();
    this._buildCheckpoints();
  }

  _catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      (2 * p1) +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  }

  _evalRaw(u) {
    const pts = this.controlPoints;
    const n = pts.length;
    const wrapped = ((u % 1) + 1) % 1;
    const scaled = wrapped * n;
    const idx = Math.floor(scaled);
    const t = scaled - idx;

    const p0 = pts[(idx - 1 + n) % n];
    const p1 = pts[idx % n];
    const p2 = pts[(idx + 1) % n];
    const p3 = pts[(idx + 2) % n];

    return {
      x: this._catmullRom(p0.x, p1.x, p2.x, p3.x, t),
      z: this._catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      w: this._catmullRom(p0.w, p1.w, p2.w, p3.w, t)
    };
  }

  _buildSplineLUT() {
    const rawCount = 2400;
    const raw = [];
    let rawLen = 0;
    for (let i = 0; i < rawCount; i++) {
      const p = this._evalRaw(i / rawCount);
      if (i > 0) {
        const dx = p.x - raw[i - 1].x;
        const dz = p.z - raw[i - 1].z;
        rawLen += Math.hypot(dx, dz);
      }
      raw.push({ ...p, s: rawLen });
    }
    rawLen += Math.hypot(raw[0].x - raw[rawCount - 1].x, raw[0].z - raw[rawCount - 1].z);
    this.totalLength = rawLen;

    this.samples = [];
    let rIdx = 0;
    for (let i = 0; i < this.sampleCount; i++) {
      const targetS = (i / this.sampleCount) * this.totalLength;
      while (rIdx < rawCount - 1 && raw[rIdx + 1].s < targetS) {
        rIdx++;
      }
      const a = raw[rIdx];
      const b = raw[(rIdx + 1) % rawCount];
      const segLen = (rIdx + 1 < rawCount ? b.s - a.s : this.totalLength - a.s) || 1;
      const frac = Math.max(0, Math.min(1, (targetS - a.s) / segLen));
      const width = Math.max(40, a.w + (b.w - a.w) * frac);
      this.samples.push({
        index: i,
        s: targetS,
        t: i / this.sampleCount,
        x: a.x + (b.x - a.x) * frac,
        z: a.z + (b.z - a.z) * frac,
        width,
        halfWidth: width * 0.5,
        tx: 1,
        tz: 0,
        nx: 0,
        nz: 1,
        curvature: 0,
        sector: 0
      });
    }

    const n = this.samples.length;
    for (let i = 0; i < n; i++) {
      const prev = this.samples[(i - 2 + n) % n];
      const next = this.samples[(i + 2) % n];
      const dx = next.x - prev.x;
      const dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      const tx = dx / len;
      const tz = dz / len;
      this.samples[i].tx = tx;
      this.samples[i].tz = tz;
      this.samples[i].nx = -tz;
      this.samples[i].nz = tx;

      const frac = i / n;
      const sec = this.sectors.find(s => frac >= s.startFrac && frac < s.endFrac) || this.sectors[0];
      this.samples[i].sector = sec.id;
    }

    for (let i = 0; i < n; i++) {
      const prev = this.samples[(i - 4 + n) % n];
      const next = this.samples[(i + 4) % n];
      const ds = (8 / n) * this.totalLength;
      const dtx = next.tx - prev.tx;
      const dtz = next.tz - prev.tz;
      const cross = this.samples[i].tx * dtz - this.samples[i].tz * dtx;
      this.samples[i].curvature = cross / (ds || 1);
    }
  }

  _buildCheckpoints() {
    const count = 12;
    this.checkpoints = [];
    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const pt = this.getPointAtFraction(frac);
      this.checkpoints.push({
        id: i,
        frac,
        s: frac * this.totalLength,
        x: pt.x,
        z: pt.z,
        tx: pt.tx,
        tz: pt.tz,
        nx: pt.nx,
        nz: pt.nz,
        halfWidth: pt.halfWidth,
        sector: pt.sector
      });
    }
  }

  getSample(index) {
    const n = this.samples.length;
    return this.samples[((index % n) + n) % n];
  }

  getPointAtDistance(s) {
    const wrapped = ((s % this.totalLength) + this.totalLength) % this.totalLength;
    return this.getPointAtFraction(wrapped / this.totalLength);
  }

  getPointAtFraction(frac) {
    const wrapped = ((frac % 1) + 1) % 1;
    const fIdx = wrapped * this.sampleCount;
    const i0 = Math.floor(fIdx) % this.sampleCount;
    const i1 = (i0 + 1) % this.sampleCount;
    const alpha = fIdx - Math.floor(fIdx);
    const a = this.samples[i0];
    const b = this.samples[i1];

    const tx = a.tx + (b.tx - a.tx) * alpha;
    const tz = a.tz + (b.tz - a.tz) * alpha;
    const tLen = Math.hypot(tx, tz) || 1;
    const ntx = tx / tLen;
    const ntz = tz / tLen;

    return {
      s: wrapped * this.totalLength,
      t: wrapped,
      x: a.x + (b.x - a.x) * alpha,
      z: a.z + (b.z - a.z) * alpha,
      width: a.width + (b.width - a.width) * alpha,
      halfWidth: a.halfWidth + (b.halfWidth - a.halfWidth) * alpha,
      tx: ntx,
      tz: ntz,
      nx: -ntz,
      nz: ntx,
      curvature: a.curvature + (b.curvature - a.curvature) * alpha,
      sector: a.sector
    };
  }

  projectPoint(x, z, hintIndex = null) {
    const n = this.samples.length;
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex !== null && hintIndex >= 0) {
      const windowRadius = 45;
      for (let offset = -windowRadius; offset <= windowRadius; offset++) {
        const idx = (hintIndex + offset + n) % n;
        const p = this.samples[idx];
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
    }

    if (bestDistSq > 2500) {
      for (let i = 0; i < n; i++) {
        const p = this.samples[i];
        const dx = x - p.x;
        const dz = z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
    }

    const sample = this.samples[bestIdx];
    const dx = x - sample.x;
    const dz = z - sample.z;
    const along = dx * sample.tx + dz * sample.tz;
    const lateral = dx * sample.nx + dz * sample.nz;
    const s = ((sample.s + along) % this.totalLength + this.totalLength) % this.totalLength;

    return {
      index: bestIdx,
      s,
      t: s / this.totalLength,
      lateral,
      absLateral: Math.abs(lateral),
      halfWidth: sample.halfWidth,
      width: sample.width,
      tx: sample.tx,
      tz: sample.tz,
      nx: sample.nx,
      nz: sample.nz,
      curvature: sample.curvature,
      sector: sample.sector,
      isOffTrack: Math.abs(lateral) > sample.halfWidth + 2.0
    };
  }

  getRecommendedCornerSpeed(s, gripFactor = 1.0) {
    const pt = this.getPointAtDistance(s);
    const absK = Math.abs(pt.curvature);
    if (absK < 0.0010) return 240; // m/s (~864 km/h flat out)
    const effectiveLatAccel = 34.0 * gripFactor;
    const v = Math.sqrt(effectiveLatAccel / absK);
    return Math.max(42, Math.min(240, v));
  }

  getSectorInfo(sectorId) {
    return this.sectors[sectorId] || this.sectors[0];
  }
}

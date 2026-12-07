export class RaceGrid {
  constructor() {
    this.liveries = {
      1: {
        number: '01',
        name: 'VORTEX',
        primary: '#d91628',
        secondary: '#121318',
        accent: '#ff3b4e',
        numberColor: '#ff3b4e',
        role: 'AI — Aggressive'
      },
      2: {
        number: '02',
        name: 'PHANTOM',
        primary: '#0b6cff',
        secondary: '#d4dce8',
        accent: '#5ce1ff',
        numberColor: '#5ce1ff',
        role: 'AI — Calculated'
      },
      3: {
        number: '03',
        name: 'PLAYER',
        primary: '#f4f7fb',
        secondary: '#262b33',
        accent: '#00e5ff',
        numberColor: '#00e5ff',
        role: 'PLAYER — MY CAR'
      },
      4: {
        number: '04',
        name: 'TITAN',
        primary: '#12101a',
        secondary: '#5b1fb8',
        accent: '#e2b740',
        numberColor: '#e2b740',
        role: 'AI — Adaptive'
      }
    };
  }

  getGridSlots(trackNav) {
    // P1: Car 01, P2: Car 02, P3: Player Car 03, P4: Car 04
    const slots = [
      { gridPos: 1, carNumber: 1, distBack: 16, lateral: -4.2 },
      { gridPos: 2, carNumber: 2, distBack: 25, lateral: 4.2 },
      { gridPos: 3, carNumber: 3, distBack: 34, lateral: -4.2 },
      { gridPos: 4, carNumber: 4, distBack: 43, lateral: 4.2 }
    ];

    return slots.map(slot => {
      const s = trackNav.totalLength - slot.distBack;
      const pt = trackNav.getPointAtDistance(s);
      const heading = Math.atan2(pt.tz, pt.tx);
      return {
        ...slot,
        s,
        x: pt.x + pt.nx * slot.lateral,
        z: pt.z + pt.nz * slot.lateral,
        heading,
        livery: this.liveries[slot.carNumber]
      };
    });
  }
}

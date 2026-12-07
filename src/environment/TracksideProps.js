import * as THREE from 'three';

export class TracksideProps {
  build(scene, trackNav) {
    const group = new THREE.Group();

    // 1. Static Wide-Body Aircraft safely parked outside racing circuit
    const aircraftSpots = [
      { x: 1050, z: 540, rotY: 0.6 },
      { x: 1220, z: 540, rotY: 0.6 },
      { x: -180, z: 745, rotY: -0.2 },
      { x: 350, z: -115, rotY: Math.PI }
    ];
    for (const sp of aircraftSpots) {
      const plane = this._createStaticAircraft();
      plane.position.set(sp.x, 0, sp.z);
      plane.rotation.y = sp.rotY;
      group.add(plane);
    }

    // 2. Braking Distance Markers before Sector 2 Heavy Braking Zone (x = 1550..1800)
    const markers = [
      { x: 1550, label: '300' },
      { x: 1650, label: '200' },
      { x: 1750, label: '100' },
      { x: 1800, label: '50' }
    ];
    for (const m of markers) {
      const board = this._createDistanceBoard(m.label);
      board.position.set(m.x, 1.8, -24.5);
      group.add(board);
    }

    // 3. Airport Floodlight Masts along Main Runway & Terminal
    const poleGeo = new THREE.CylinderGeometry(0.22, 0.35, 22, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.7 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
    const lampGeo = new THREE.BoxGeometry(3.2, 0.9, 0.6);

    for (let x = -800; x <= 2200; x += 300) {
      for (const z of [-42, 42]) {
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(x, 11, z);
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.set(x, 22, z);
        group.add(pole, lamp);
      }
    }

    // 4. Windsocks near Runway thresholds
    for (const wx of [-950, 1920]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 8, 6), poleMat);
      pole.position.set(wx, 4, -36);
      const sock = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 3.2, 8),
        new THREE.MeshBasicMaterial({ color: 0xff5500 })
      );
      sock.rotation.z = -Math.PI * 0.42;
      sock.position.set(wx + 1.5, 7.6, -36);
      group.add(pole, sock);
    }

    scene.add(group);
    return group;
  }

  _createStaticAircraft() {
    const plane = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.35, metalness: 0.25 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x162d54, roughness: 0.4 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8 });

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 46, 12), whiteMat);
    fuselage.rotation.z = Math.PI * 0.5;
    fuselage.position.y = 4.5;
    plane.add(fuselage);

    const wings = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 44), whiteMat);
    wings.position.set(2, 4.0, 0);
    plane.add(wings);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(6, 9, 0.5), navyMat);
    tailFin.position.set(-20, 9.5, 0);
    plane.add(tailFin);

    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, 15), whiteMat);
    hStab.position.set(-20, 5.2, 0);
    plane.add(hStab);

    for (const z of [-9, 9]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 4.5, 10), metalMat);
      eng.rotation.z = Math.PI * 0.5;
      eng.position.set(4, 2.8, z);
      plane.add(eng);
    }

    return plane;
  }

  _createDistanceBoard(text) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ff3344';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 66);
    const tex = new THREE.CanvasTexture(c);
    return new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 2.2, 2.2),
      new THREE.MeshBasicMaterial({ map: tex })
    );
  }
}

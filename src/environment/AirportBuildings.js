import * as THREE from 'three';

export class AirportBuildings {
  build(scene) {
    const group = new THREE.Group();

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x383e48, roughness: 0.8 });
    const metalWallMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.65, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x0f294a,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.15
    });
    const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2a44 });

    // 1. Huge Aircraft Hangars along Sector 4 (Hangar Sweeper, z = +790..+850)
    for (let i = 0; i < 4; i++) {
      const hx = -520 + i * 260;
      const hz = 830;
      const hangar = new THREE.Group();
      hangar.position.set(hx, 0, hz);

      const body = new THREE.Mesh(new THREE.BoxGeometry(165, 34, 95), metalWallMat);
      body.position.y = 17;
      body.castShadow = true;
      hangar.add(body);

      const roof = new THREE.Mesh(
        new THREE.CylinderGeometry(48, 48, 165, 16, 1, false, 0, Math.PI),
        metalWallMat
      );
      roof.rotation.z = Math.PI * 0.5;
      roof.rotation.y = Math.PI * 0.5;
      roof.position.y = 34;
      hangar.add(roof);

      // Illuminated hangar bay door facing track
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(120, 22), warmGlowMat);
      bay.rotation.y = Math.PI;
      bay.position.set(0, 11, -47.8);
      hangar.add(bay);

      group.add(hangar);
    }

    // 2. Sweeping Glass Passenger Terminal (Sector 3, near x = 1100, z = 690)
    const terminal = new THREE.Group();
    terminal.position.set(1120, 0, 710);
    const termMain = new THREE.Mesh(new THREE.BoxGeometry(420, 28, 78), concreteMat);
    termMain.position.y = 14;
    const termGlass = new THREE.Mesh(new THREE.BoxGeometry(410, 18, 80), glassMat);
    termGlass.position.y = 15;
    const termRoof = new THREE.Mesh(new THREE.BoxGeometry(440, 4, 96), metalWallMat);
    termRoof.position.y = 29;
    terminal.add(termMain, termGlass, termRoof);

    // Concourse piers
    for (let p = -140; p <= 140; p += 140) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 70), glassMat);
      pier.position.set(p, 7, -65);
      terminal.add(pier);
    }
    group.add(terminal);

    // 3. Cargo Terminal & Maintenance Facilities (North side of Main Runway, z = -170)
    for (let i = 0; i < 3; i++) {
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(190, 22, 68), metalWallMat);
      cargo.position.set(220 + i * 260, 11, -175);
      group.add(cargo);
    }

    // 4. Tall Airport Control Tower (x = 740, z = -140)
    const tower = new THREE.Group();
    tower.position.set(740, 0, -140);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 9.5, 76, 12), concreteMat);
    shaft.position.y = 38;
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(15, 10, 12, 12), glassMat);
    cab.position.y = 81;
    const towerRoof = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 2.5, 12), metalWallMat);
    towerRoof.position.y = 88;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.8, 16, 6), metalWallMat);
    mast.position.y = 97;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), beaconMat);
    beacon.position.y = 105;
    tower.add(shaft, cab, towerRoof, mast, beacon);
    group.add(tower);

    // 5. Distant City Skyline Silhouettes (gives immense sense of scale & speed)
    const skylineMat = new THREE.MeshStandardMaterial({
      color: 0x161d2b,
      emissive: 0x0b1220,
      roughness: 0.9
    });
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2;
      const dist = 2600 + (i % 5) * 260;
      const h = 75 + ((i * 37) % 190);
      const w = 55 + ((i * 23) % 70);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), skylineMat);
      b.position.set(600 + Math.cos(angle) * dist, h * 0.5, 250 + Math.sin(angle) * dist);
      group.add(b);
    }

    scene.add(group);
    return group;
  }
}

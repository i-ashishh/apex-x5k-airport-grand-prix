import * as THREE from 'three';

export class Taxiways {
  build(scene, trackNav) {
    const group = new THREE.Group();

    // Blue taxiway edge lights along sectors 2-5 (outside the main runway)
    const blueLightGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.45, 6);
    const blueLightMat = new THREE.MeshBasicMaterial({ color: 0x1e90ff });
    const lightPositions = [];

    for (let i = 0; i < trackNav.sampleCount; i += 8) {
      const s = trackNav.getSample(i);
      if (s.sector >= 1 && s.sector <= 4) {
        lightPositions.push({
          x: s.x + s.nx * (s.halfWidth + 1.8),
          z: s.z + s.nz * (s.halfWidth + 1.8)
        });
        lightPositions.push({
          x: s.x - s.nx * (s.halfWidth + 1.8),
          z: s.z - s.nz * (s.halfWidth + 1.8)
        });
      }
    }

    const instancedBlue = new THREE.InstancedMesh(blueLightGeo, blueLightMat, lightPositions.length);
    const dummy = new THREE.Object3D();
    lightPositions.forEach((p, idx) => {
      dummy.position.set(p.x, 0.22, p.z);
      dummy.updateMatrix();
      instancedBlue.setMatrixAt(idx, dummy.matrix);
    });
    group.add(instancedBlue);

    // Apron & taxiway connector slabs linking runway to Terminal & Hangars
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.85 });
    const terminalApron = new THREE.Mesh(new THREE.PlaneGeometry(1100, 320), apronMat);
    terminalApron.rotation.x = -Math.PI * 0.5;
    terminalApron.position.set(1100, 0.01, 440);
    terminalApron.receiveShadow = true;
    group.add(terminalApron);

    const hangarApron = new THREE.Mesh(new THREE.PlaneGeometry(1300, 340), apronMat);
    hangarApron.rotation.x = -Math.PI * 0.5;
    hangarApron.position.set(-200, 0.01, 560);
    hangarApron.receiveShadow = true;
    group.add(hangarApron);

    // Yellow taxiway signs
    const signConfigs = [
      { x: 1850, z: 32, text: 'TWY A ->' },
      { x: 1320, z: 480, text: 'TERMINAL' },
      { x: -50, z: 670, text: 'HANGARS' },
      { x: -640, z: -120, text: 'RWY 09L ->' }
    ];
    for (const sc of signConfigs) {
      const sign = this._createTaxiwaySign(sc.text);
      sign.position.set(sc.x, 1.4, sc.z);
      group.add(sign);
    }

    scene.add(group);
    return group;
  }

  _createTaxiwaySign(text) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5c400';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
    const tex = new THREE.CanvasTexture(c);
    return new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 1.3, 0.35),
      new THREE.MeshBasicMaterial({ map: tex })
    );
  }
}

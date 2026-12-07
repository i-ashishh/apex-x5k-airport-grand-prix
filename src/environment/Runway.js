import * as THREE from 'three';

export class Runway {
  build(scene) {
    const group = new THREE.Group();

    // 4,000m Ultra-Wide Main Runway tarmac (x = -1100 to +2900, width = 68m)
    const runwayLength = 4000;
    const runwayWidth = 68;

    const tex = this._createRunwayTexture();
    const runwayMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.08
    });

    const runwayGeo = new THREE.PlaneGeometry(runwayLength, runwayWidth);
    runwayGeo.rotateX(-Math.PI * 0.5);
    const runwayMesh = new THREE.Mesh(runwayGeo, runwayMat);
    runwayMesh.position.set(900, 0.02, 0);
    runwayMesh.receiveShadow = true;
    group.add(runwayMesh);

    this._addThresholdMarkings(group, -1060, '09L');
    this._addThresholdMarkings(group, 2860, '27R');

    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x0a0b0d,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    for (const bx of [1720, 1800, 1880, 1950]) {
      const skid = new THREE.Mesh(new THREE.PlaneGeometry(140, 16), skidMat);
      skid.rotation.x = -Math.PI * 0.5;
      skid.position.set(bx, 0.035, 0);
      group.add(skid);
    }

    const lightCount = 160;
    const bulbGeo = new THREE.BoxGeometry(0.5, 0.28, 0.5);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });
    const edgeLights = new THREE.InstancedMesh(bulbGeo, edgeMat, lightCount * 2);

    const centerMat = new THREE.MeshBasicMaterial({ color: 0xaee8ff });
    const centerLights = new THREE.InstancedMesh(bulbGeo, centerMat, lightCount);

    const dummy = new THREE.Object3D();
    let eIdx = 0;
    for (let i = 0; i < lightCount; i++) {
      const x = -1080 + (i / (lightCount - 1)) * 3960;
      dummy.position.set(x, 0.14, -32.5);
      dummy.updateMatrix();
      edgeLights.setMatrixAt(eIdx++, dummy.matrix);

      dummy.position.set(x, 0.14, 32.5);
      dummy.updateMatrix();
      edgeLights.setMatrixAt(eIdx++, dummy.matrix);

      dummy.position.set(x, 0.06, 0);
      dummy.updateMatrix();
      centerLights.setMatrixAt(i, dummy.matrix);
    }

    group.add(edgeLights, centerLights);
    scene.add(group);
    return group;
  }

  _createRunwayTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#262930';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.fillStyle = '#e8edf2';
    ctx.fillRect(0, 14, 512, 8);
    ctx.fillRect(0, 490, 512, 8);

    ctx.fillStyle = '#f5f8fa';
    ctx.fillRect(32, 250, 190, 12);
    ctx.fillRect(288, 250, 190, 12);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(90, 1);
    return tex;
  }

  _addThresholdMarkings(group, xPos, label) {
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf0f4f8 });
    for (let z = -26; z <= 26; z += 5.2) {
      if (Math.abs(z) < 2.5) continue;
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(36, 2.4), whiteMat);
      stripe.rotation.x = -Math.PI * 0.5;
      stripe.position.set(xPos, 0.03, z);
      group.add(stripe);
    }

    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = '#f0f4f8';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 64);

    const tex = new THREE.CanvasTexture(c);
    const numMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 15),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    numMesh.rotation.x = -Math.PI * 0.5;
    numMesh.rotation.z = xPos < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    numMesh.position.set(xPos + (xPos < 0 ? 45 : -45), 0.035, 0);
    group.add(numMesh);
  }
}

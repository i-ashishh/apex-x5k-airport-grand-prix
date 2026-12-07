import * as THREE from 'three';

export class RaceCircuit {
  constructor() {
    this.startLightBulbs = [];
  }

  build(scene, trackNav) {
    const group = new THREE.Group();

    const groundGeo = new THREE.PlaneGeometry(9000, 9000);
    groundGeo.rotateX(-Math.PI * 0.5);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a2028,
      roughness: 0.95,
      metalness: 0.05
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(500, -0.02, 200);
    ground.receiveShadow = true;
    group.add(ground);

    const n = trackNav.sampleCount;
    const trackPos = [];
    const trackUV = [];
    const trackIdx = [];

    const kerbPos = [];
    const kerbColors = [];
    const kerbIdx = [];

    const barrierPos = [];
    const barrierIdx = [];

    for (let i = 0; i <= n; i++) {
      const s = trackNav.getSample(i % n);
      const hw = s.halfWidth;
      const runoffW = hw + 13.5;

      trackPos.push(s.x - s.nx * runoffW, 0.025, s.z - s.nz * runoffW);
      trackPos.push(s.x + s.nx * runoffW, 0.025, s.z + s.nz * runoffW);
      const u = (i / n) * 180;
      trackUV.push(0, u, 1, u);

      const isCorner = Math.abs(s.curvature) > 0.0014;
      const isRed = Math.floor(i / 2) % 2 === 0;
      const cR = isCorner ? (isRed ? 0.9 : 0.95) : 0.85;
      const cG = isCorner ? (isRed ? 0.12 : 0.95) : 0.72;
      const cB = isCorner ? (isRed ? 0.14 : 0.95) : 0.1;

      for (const side of [-1, 1]) {
        const inner = side * (hw - 0.3);
        const outer = side * (hw + 1.6);
        kerbPos.push(s.x + s.nx * inner, 0.04, s.z + s.nz * inner);
        kerbPos.push(s.x + s.nx * outer, 0.04, s.z + s.nz * outer);
        kerbColors.push(cR, cG, cB, cR, cG, cB);
      }

      for (const side of [-1, 1]) {
        const bDist = side * (hw + 13.8);
        barrierPos.push(s.x + s.nx * bDist, 0, s.z + s.nz * bDist);
        barrierPos.push(s.x + s.nx * bDist, 1.4, s.z + s.nz * bDist);
      }

      if (i < n) {
        const base = i * 2;
        trackIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);

        const kBase = i * 4;
        kerbIdx.push(kBase, kBase + 1, kBase + 4, kBase + 1, kBase + 5, kBase + 4);
        kerbIdx.push(kBase + 2, kBase + 6, kBase + 3, kBase + 3, kBase + 6, kBase + 7);

        const bBase = i * 4;
        barrierIdx.push(bBase, bBase + 4, bBase + 1, bBase + 1, bBase + 4, bBase + 5);
        barrierIdx.push(bBase + 2, bBase + 3, bBase + 6, bBase + 3, bBase + 7, bBase + 6);
      }
    }

    const trackGeo = new THREE.BufferGeometry();
    trackGeo.setAttribute('position', new THREE.Float32BufferAttribute(trackPos, 3));
    trackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(trackUV, 2));
    trackGeo.setIndex(trackIdx);
    trackGeo.computeVertexNormals();

    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x22262d,
      roughness: 0.78,
      metalness: 0.08
    });
    const trackMesh = new THREE.Mesh(trackGeo, trackMat);
    trackMesh.receiveShadow = true;
    group.add(trackMesh);

    const kerbGeo = new THREE.BufferGeometry();
    kerbGeo.setAttribute('position', new THREE.Float32BufferAttribute(kerbPos, 3));
    kerbGeo.setAttribute('color', new THREE.Float32BufferAttribute(kerbColors, 3));
    kerbGeo.setIndex(kerbIdx);
    kerbGeo.computeVertexNormals();
    const kerbMesh = new THREE.Mesh(
      kerbGeo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    );
    group.add(kerbMesh);

    const barrierGeo = new THREE.BufferGeometry();
    barrierGeo.setAttribute('position', new THREE.Float32BufferAttribute(barrierPos, 3));
    barrierGeo.setIndex(barrierIdx);
    barrierGeo.computeVertexNormals();
    const barrierMesh = new THREE.Mesh(
      barrierGeo,
      new THREE.MeshStandardMaterial({
        color: 0x3b4252,
        metalness: 0.55,
        roughness: 0.45,
        side: THREE.DoubleSide
      })
    );
    group.add(barrierMesh);

    this._buildStartGantry(group);

    const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const gridSlots = [
      { x: -16, z: -4.2 },
      { x: -25, z: 4.2 },
      { x: -34, z: -4.2 },
      { x: -43, z: 4.2 }
    ];
    for (const gs of gridSlots) {
      const lineFront = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.4), gridMat);
      lineFront.rotation.x = -Math.PI * 0.5;
      lineFront.position.set(gs.x + 2.8, 0.04, gs.z);
      group.add(lineFront);
    }

    scene.add(group);
    return group;
  }

  _buildStartGantry(group) {
    const sfCanvas = document.createElement('canvas');
    sfCanvas.width = 64;
    sfCanvas.height = 512;
    const ctx = sfCanvas.getContext('2d');
    for (let y = 0; y < 512; y += 16) {
      for (let x = 0; x < 64; x += 16) {
        ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? '#ffffff' : '#111318';
        ctx.fillRect(x, y, 16, 16);
      }
    }
    const sfTex = new THREE.CanvasTexture(sfCanvas);
    const sfLine = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 64),
      new THREE.MeshBasicMaterial({ map: sfTex })
    );
    sfLine.rotation.x = -Math.PI * 0.5;
    sfLine.position.set(0, 0.042, 0);
    group.add(sfLine);

    const trussMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, metalness: 0.8, roughness: 0.3 });
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 11.5, 1.5), trussMat);
    pylonL.position.set(0, 5.75, -34);
    const pylonR = pylonL.clone();
    pylonR.position.z = 34;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 70), trussMat);
    beam.position.set(0, 10.6, 0);
    group.add(pylonL, pylonR, beam);

    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 9.5), new THREE.MeshStandardMaterial({ color: 0x0b0d10 }));
    pod.position.set(-1.1, 9.1, 0);
    group.add(pod);

    this.startLightBulbs = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x2a0808 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), mat);
      bulb.position.set(-1.5, 9.1, -3.2 + i * 1.6);
      group.add(bulb);
      this.startLightBulbs.push(mat);
    }
  }

  setStartLights(litCount, green = false) {
    for (let i = 0; i < this.startLightBulbs.length; i++) {
      if (green) {
        this.startLightBulbs[i].color.setHex(0x00ff66);
      } else if (i < litCount) {
        this.startLightBulbs[i].color.setHex(0xff1a24);
      } else {
        this.startLightBulbs[i].color.setHex(0x2a0808);
      }
    }
  }
}

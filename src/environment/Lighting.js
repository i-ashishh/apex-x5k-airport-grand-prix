import * as THREE from 'three';

export class Lighting {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.sunLight = null;
    this.hemiLight = null;
    this.skyMesh = null;
    this._setup();
  }

  _setup() {
    // Rich dusk-to-golden-hour motorsport atmosphere so runway & car lights pop
    this.scene.background = new THREE.Color(0x0c1322);
    this.scene.fog = new THREE.FogExp2(0x0f182a, 0.00038);

    // Sky dome gradient
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 4;
    skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#070b16');
    grad.addColorStop(0.42, '#162442');
    grad.addColorStop(0.55, '#2b3d63');
    grad.addColorStop(0.66, '#d67c4a');
    grad.addColorStop(0.75, '#192233');
    grad.addColorStop(1.0, '#0c1018');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    const skyGeo = new THREE.SphereGeometry(5200, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    this.hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x242933, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe1c2, 2.2);
    this.sunLight.position.set(160, 140, -120);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 110;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  applyQualityPreset(preset) {
    if (!this.sunLight) return;
    if (preset === 'LOW') {
      this.sunLight.castShadow = false;
      this.renderer.shadowMap.enabled = false;
    } else if (preset === 'MEDIUM') {
      this.sunLight.castShadow = true;
      this.renderer.shadowMap.enabled = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
    } else if (preset === 'HIGH') {
      this.sunLight.castShadow = true;
      this.renderer.shadowMap.enabled = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
    } else {
      this.sunLight.castShadow = true;
      this.renderer.shadowMap.enabled = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
    }
  }

  update(targetX, targetZ) {
    if (this.sunLight) {
      this.sunLight.position.set(targetX + 140, 140, targetZ - 110);
      this.sunLight.target.position.set(targetX, 0, targetZ);
    }
    if (this.skyMesh) {
      this.skyMesh.position.set(targetX, 0, targetZ);
    }
  }
}

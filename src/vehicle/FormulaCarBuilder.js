import * as THREE from 'three';

export class FormulaCarBuilder {
  constructor() {
    this.carbonTexture = this._createCarbonTexture();
  }

  _createCarbonTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#111419';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#222730';
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        if ((x + y) % 16 === 0) {
          ctx.fillRect(x, y, 4, 4);
          ctx.fillRect(x + 4, y + 4, 4, 4);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
  }

  _createNumberTexture(numStr, accentColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 118, 118);
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 76px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numStr, 64, 68);
    return new THREE.CanvasTexture(canvas);
  }

  buildCar(livery) {
    const root = new THREE.Group();
    root.rotation.order = 'YXZ';

    const chassis = new THREE.Group();
    root.add(chassis);

    const primaryMat = new THREE.MeshStandardMaterial({
      color: livery.primary,
      metalness: 0.55,
      roughness: 0.16
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: livery.secondary,
      metalness: 0.62,
      roughness: 0.22
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: livery.accent,
      emissive: livery.accent,
      emissiveIntensity: 0.72,
      metalness: 0.45,
      roughness: 0.18
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x181b21,
      map: this.carbonTexture,
      metalness: 0.42,
      roughness: 0.36
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x9aa4b8,
      metalness: 0.9,
      roughness: 0.2
    });
    const tyreMat = new THREE.MeshStandardMaterial({
      color: 0x131518,
      metalness: 0.08,
      roughness: 0.78
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      metalness: 0.88,
      roughness: 0.22
    });
    const brakeDiscMat = new THREE.MeshStandardMaterial({
      color: 0x5c606a,
      emissive: 0xff3b00,
      emissiveIntensity: 0.0,
      metalness: 0.78,
      roughness: 0.32
    });
    const exhaustMat = new THREE.MeshStandardMaterial({
      color: 0x2c3038,
      emissive: 0xff6611,
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.25
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x44d8ff,
      transparent: true,
      opacity: 0.0
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x9ae0ff,
      transparent: true,
      opacity: 0.38,
      metalness: 0.92,
      roughness: 0.08
    });

    // 1. Amplified Sculpted Carbon-Fibre Monocoque & Razor Nose Cone
    const monoShape = new THREE.Shape();
    monoShape.moveTo(-2.05, 0.11);
    monoShape.lineTo(1.05, 0.11);
    monoShape.lineTo(2.75, 0.17);
    monoShape.lineTo(2.92, 0.28);
    monoShape.lineTo(1.45, 0.48);
    monoShape.lineTo(0.55, 0.64);
    monoShape.lineTo(-0.35, 0.68);
    monoShape.lineTo(-1.45, 0.62);
    monoShape.lineTo(-2.12, 0.36);
    monoShape.closePath();

    const monoGeo = new THREE.ExtrudeGeometry(monoShape, {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.045,
      bevelSegments: 3
    });
    monoGeo.translate(0, 0, -0.28);
    const monocoque = new THREE.Mesh(monoGeo, primaryMat);
    monocoque.castShadow = true;
    chassis.add(monocoque);

    // Illuminated Nose Blade & Front Aero Canards
    const noseTip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.36), accentMat);
    noseTip.position.set(2.74, 0.22, 0);
    chassis.add(noseTip);

    for (const side of [-1, 1]) {
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.025, 0.24), carbonMat);
      canard.position.set(1.95, 0.34, side * 0.36);
      canard.rotation.x = side * 0.22;
      canard.rotation.z = 0.15;
      chassis.add(canard);
    }

    // 2. Massive Ground-Effect Underfloor, Neon/Titanium Side Skirts & Venturi Diffuser
    const floor = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.05, 2.02), carbonMat);
    floor.position.set(-0.2, 0.075, 0);
    floor.castShadow = true;
    chassis.add(floor);

    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.13, 0.045), carbonMat);
      skirt.position.set(-0.25, 0.13, side * 1.01);
      chassis.add(skirt);

      // Glowing ground-effect edge trim
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.028, 0.025), accentMat);
      trim.position.set(-0.25, 0.085, side * 1.03);
      chassis.add(trim);
    }

    const diffuserBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 1.52), carbonMat);
    diffuserBase.position.set(-2.22, 0.16, 0);
    diffuserBase.rotation.z = -0.24;
    chassis.add(diffuserBase);
    for (let z = -0.6; z <= 0.6; z += 0.24) {
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.03), accentMat);
      strake.position.set(-2.25, 0.18, z);
      chassis.add(strake);
    }

    // 3. Sculpted Sidepods, Intercooler Louvres & Multi-Plane Bargeboards
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 0.6), secondaryMat);
      pod.position.set(-0.28, 0.34, side * 0.66);
      pod.castShadow = true;
      chassis.add(pod);

      const podTopBlade = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.04, 0.48), primaryMat);
      podTopBlade.position.set(-0.32, 0.53, side * 0.64);
      chassis.add(podTopBlade);

      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.5), carbonMat);
      scoop.position.set(0.68, 0.35, side * 0.66);
      chassis.add(scoop);

      const scoopLip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.52), accentMat);
      scoopLip.position.set(0.79, 0.35, side * 0.66);
      chassis.add(scoopLip);

      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.035), accentMat);
      barge.position.set(0.86, 0.28, side * 0.86);
      barge.rotation.y = side * 0.2;
      chassis.add(barge);
    }

    // 4. Sculpted Engine Cover, Twin Turbo Snorkel & Illuminated Shark Fin
    const airbox = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.55, 10), carbonMat);
    airbox.rotation.z = Math.PI * 0.5;
    airbox.position.set(-0.32, 0.9, 0);
    chassis.add(airbox);

    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.4, 0.04), primaryMat);
    sharkFin.position.set(-1.18, 0.82, 0);
    chassis.add(sharkFin);

    const finSpine = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.05), accentMat);
    finSpine.position.set(-1.18, 1.02, 0);
    chassis.add(finSpine);

    const numTex = this._createNumberTexture(livery.number, livery.numberColor);
    const numMat = new THREE.MeshBasicMaterial({ map: numTex });
    const noseBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), numMat);
    noseBadge.rotation.x = -Math.PI * 0.5;
    noseBadge.rotation.z = -Math.PI * 0.5;
    noseBadge.position.set(1.78, 0.41, 0);
    chassis.add(noseBadge);

    // 5. Cockpit, Titanium Halo & Telemetry Steering Wheel
    const cockpitTub = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.48), carbonMat);
    cockpitTub.position.set(0.18, 0.55, 0);
    chassis.add(cockpitTub);

    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.44), glassMat);
    windscreen.position.set(0.58, 0.68, 0);
    windscreen.rotation.z = -0.45;
    chassis.add(windscreen);

    const haloStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.34, 8), titaniumMat);
    haloStem.position.set(0.6, 0.78, 0);
    haloStem.rotation.z = -0.55;
    chassis.add(haloStem);

    const haloArc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 18, Math.PI * 1.15), carbonMat);
    haloArc.rotation.x = Math.PI * 0.5;
    haloArc.rotation.z = Math.PI * 0.42;
    haloArc.position.set(0.22, 0.87, 0);
    chassis.add(haloArc);

    const steeringWheel = new THREE.Group();
    steeringWheel.position.set(0.48, 0.65, 0);
    const wheelBody = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.28), carbonMat);
    const wheelScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.13, 0.07),
      new THREE.MeshBasicMaterial({ color: livery.accent })
    );
    wheelScreen.rotation.y = -Math.PI * 0.5;
    wheelScreen.position.set(-0.022, 0.02, 0);
    steeringWheel.add(wheelBody, wheelScreen);
    chassis.add(steeringWheel);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), accentMat);
    helmet.position.set(0.05, 0.74, 0);
    chassis.add(helmet);

    // 6. Aggressive 4-Element Front Wing & Sculpted Endplates
    const frontWingGroup = new THREE.Group();
    frontWingGroup.position.set(2.7, 0.14, 0);
    const fwMain = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 2.22), carbonMat);
    const fwFlap1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 2.16), primaryMat);
    fwFlap1.position.set(-0.15, 0.055, 0);
    fwFlap1.rotation.z = 0.24;
    const fwFlap2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.026, 2.1), accentMat);
    fwFlap2.position.set(-0.28, 0.115, 0);
    fwFlap2.rotation.z = 0.36;
    frontWingGroup.add(fwMain, fwFlap1, fwFlap2);

    for (const side of [-1, 1]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.04), primaryMat);
      endplate.position.set(-0.04, 0.12, side * 1.11);
      const endStrip = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.045), accentMat);
      endStrip.position.set(-0.04, 0.26, side * 1.11);
      frontWingGroup.add(endplate, endStrip);
    }
    chassis.add(frontWingGroup);

    // 7. Massive Swan-Neck Multi-Element Rear Wing (with Active DRS/Airbrake)
    const rearWingGroup = new THREE.Group();
    rearWingGroup.position.set(-2.38, 1.02, 0);
    const rwPylonL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.035), carbonMat);
    rwPylonL.position.set(0.06, -0.3, -0.24);
    const rwPylonR = rwPylonL.clone();
    rwPylonR.position.z = 0.24;
    const rwLower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 1.66), carbonMat);
    const rwEndL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.04), primaryMat);
    rwEndL.position.set(-0.04, 0.14, -0.84);
    const rwEndR = rwEndL.clone();
    rwEndR.position.z = 0.84;

    const rearWingFlap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 1.64), accentMat);
    rearWingFlap.position.set(-0.16, 0.18, 0);
    rearWingFlap.rotation.z = 0.38;

    rearWingGroup.add(rwPylonL, rwPylonR, rwLower, rwEndL, rwEndR, rearWingFlap);
    chassis.add(rearWingGroup);

    // 8. Twin Rear Exhaust Outlets + Overboost Afterburner Flame Cones + Rain Light
    const exhaustMeshes = [];
    const flameCones = [];
    for (const side of [-1, 1]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.36, 12), exhaustMat);
      ex.rotation.z = Math.PI * 0.5;
      ex.position.set(-2.25, 0.38, side * 0.13);
      chassis.add(ex);
      exhaustMeshes.push(ex);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 10), flameMat);
      cone.rotation.z = Math.PI * 0.5;
      cone.position.set(-2.65, 0.38, side * 0.13);
      chassis.add(cone);
      flameCones.push(cone);
    }
    const rainLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.11, 0.07),
      new THREE.MeshBasicMaterial({ color: 0xff2233 })
    );
    rainLight.position.set(-2.48, 0.25, 0);
    chassis.add(rainLight);

    // 9. Wider Exposed Open Wheels, Slicks, Brake Discs & Pushrod Suspension
    const wheelPositions = [
      { name: 'FL', x: 1.88, z: -1.02, front: true },
      { name: 'FR', x: 1.88, z: 1.02, front: true },
      { name: 'RL', x: -1.78, z: -1.04, front: false },
      { name: 'RR', x: -1.78, z: 1.04, front: false }
    ];

    const wheels = [];
    const brakeDiscs = [];

    for (const wp of wheelPositions) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wp.x, 0.38, wp.z);
      root.add(steerPivot);

      const spinGroup = new THREE.Group();
      steerPivot.add(spinGroup);

      const tyreWidth = wp.front ? 0.38 : 0.46;
      const tyreGeo = new THREE.CylinderGeometry(0.38, 0.38, tyreWidth, 28);
      tyreGeo.rotateX(Math.PI * 0.5);
      const tyre = new THREE.Mesh(tyreGeo, tyreMat);
      tyre.castShadow = true;
      spinGroup.add(tyre);

      const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, tyreWidth + 0.015, 18);
      rimGeo.rotateX(Math.PI * 0.5);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      spinGroup.add(rim);

      const ringGeo = new THREE.TorusGeometry(0.21, 0.018, 8, 24);
      const ring = new THREE.Mesh(ringGeo, accentMat);
      ring.position.z = (wp.z > 0 ? 1 : -1) * (tyreWidth * 0.51);
      spinGroup.add(ring);

      const discGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.035, 18);
      discGeo.rotateX(Math.PI * 0.5);
      const disc = new THREE.Mesh(discGeo, brakeDiscMat.clone());
      disc.position.z = (wp.z > 0 ? -1 : 1) * 0.15;
      steerPivot.add(disc);
      brakeDiscs.push(disc);

      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.07), accentMat);
      caliper.position.set(-0.12, 0.04, disc.position.z);
      steerPivot.add(caliper);

      const signZ = wp.z > 0 ? 1 : -1;
      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.72), titaniumMat);
      upperArm.position.set(wp.x, 0.46, signZ * 0.6);
      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.028, 0.75), carbonMat);
      lowerArm.position.set(wp.x, 0.29, signZ * 0.6);
      const pushrod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 6), titaniumMat);
      pushrod.rotation.x = signZ * 1.15;
      pushrod.position.set(wp.x - 0.08, 0.44, signZ * 0.59);
      chassis.add(upperArm, lowerArm, pushrod);

      wheels.push({ steerPivot, spinGroup, baseY: 0.38, front: wp.front });
    }

    // 10. High-Intensity Laser Headlights
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xeef9ff });
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.1), headlightMat);
      hl.position.set(2.52, 0.26, side * 0.22);
      chassis.add(hl);
    }

    return {
      root,
      chassis,
      steeringWheel,
      rearWingFlap,
      wheels,
      brakeDiscs,
      exhaustMat,
      flameMat,
      flameCones,
      rainLight
    };
  }
}

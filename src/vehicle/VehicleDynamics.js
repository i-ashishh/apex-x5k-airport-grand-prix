import { Powertrain } from './Powertrain.js';
import { Transmission } from './Transmission.js';
import { Aerodynamics } from './Aerodynamics.js';
import { Suspension } from './Suspension.js';
import { TyreModel } from './TyreModel.js';
import { DamageSystem } from './DamageSystem.js';

export class VehicleDynamics {
  constructor() {
    this.massKg = 798;
    this.wheelbase = 3.55;
    this.gravity = 9.81;
    this.rollingResistanceCoeff = 0.014;

    this.powertrain = new Powertrain();
    this.transmission = new Transmission();
    this.aerodynamics = new Aerodynamics();
    this.suspension = new Suspension();
    this.tyreModel = new TyreModel();
    this.damageSystem = new DamageSystem();
  }

  step(state, dt, trackNav, options = {}) {
    const { raceActive = true, enduranceMode = false } = options;

    const proj = trackNav.projectPoint(state.x, state.z, state.trackIndex);
    state.trackIndex = proj.index;
    state.trackS = proj.s;
    state.lateralOffset = proj.lateral;
    state.currentSector = proj.sector;
    state.isOffTrack = proj.isOffTrack;

    const cosH = Math.cos(state.heading);
    const sinH = Math.sin(state.heading);
    const vForward = state.vx * cosH + state.vz * sinH;
    const vLateral = -state.vx * sinH + state.vz * cosH;

    state.forwardSpeed = vForward;
    state.lateralSpeed = vLateral;
    state.speedKmh = Math.abs(vForward) * 3.6;
    if (state.speedKmh > state.bestSpeedKmh) {
      state.bestSpeedKmh = state.speedKmh;
    }

    this.transmission.step(state, dt, raceActive);
    this.powertrain.step(state, dt);

    if (!raceActive) {
      state.vx = 0;
      state.vz = 0;
      state.yawRate = 0;
      state.forwardSpeed = 0;
      state.lateralSpeed = 0;
      state.speedKmh = 0;
      return { impactSpeed: 0 };
    }

    const aero = this.aerodynamics.step(state, dt);
    const staticWeightN = this.massKg * this.gravity;
    const totalNormalN = staticWeightN + aero.totalDownforceN;

    // Speed-sensitive smooth progressive steering
    const speedAbs = Math.abs(vForward);
    const maxSteerAtSpeed = 0.062 + 0.365 / (1 + Math.pow(speedAbs / 36, 1.5));
    const targetSteerAngle = state.steerInput * maxSteerAtSpeed;
    state.steerAngle += (targetSteerAngle - state.steerAngle) * Math.min(1, 12.5 * dt);

    let slipAngle = 0;
    if (speedAbs > 3.5) {
      const lateralAngle = Math.atan2(vLateral, Math.max(3.5, speedAbs));
      slipAngle = state.steerAngle - lateralAngle;
    }
    state.slipAngle = slipAngle;

    const totalRatio = this.transmission.getTotalRatio(state.gear);
    let rawDriveForceN = 0;
    if (state.gear !== 0) {
      rawDriveForceN =
        (state.engineTorqueNm * totalRatio * this.transmission.efficiency) /
        this.transmission.wheelRadius;
    }

    const avgBrakeTemp =
      (state.brakeTemps[0] + state.brakeTemps[1] + state.brakeTemps[2] + state.brakeTemps[3]) * 0.25;
    const brakeFade = avgBrakeTemp > 780 ? Math.max(0.68, 1.0 - (avgBrakeTemp - 780) / 850) : 1.0;
    const maxBrakeForceN = (20500 + aero.totalDownforceN * 0.78) * brakeFade;
    const brakeInput = Math.max(state.brake, state.handbrake ? 0.65 : 0);
    const brakeSign = vForward >= 0 ? -1 : 1;
    const rawBrakeForceN = brakeInput > 0.01 ? brakeSign * brakeInput * maxBrakeForceN : 0;

    const brakeHeat = brakeInput * speedAbs * 2.2;
    const brakeCool = (avgBrakeTemp - 90) * (0.16 + speedAbs * 0.004);
    for (let i = 0; i < 4; i++) {
      const biasShare = i < 2 ? state.brakeBias * 1.15 : (1 - state.brakeBias) * 0.95;
      state.brakeTemps[i] += (brakeHeat * biasShare - brakeCool) * dt;
      state.brakeTemps[i] = Math.max(60, Math.min(1150, state.brakeTemps[i]));
    }

    const netLongDemandN = rawDriveForceN + rawBrakeForceN;
    const tyre = this.tyreModel.step(state, totalNormalN, slipAngle, netLongDemandN, dt, enduranceMode);

    let appliedLongForceN = netLongDemandN;
    state.absActive = false;
    if (appliedLongForceN > tyre.availLongForceN) {
      appliedLongForceN = state.tractionControl ? tyre.availLongForceN : tyre.availLongForceN * 0.85;
    } else if (appliedLongForceN < -tyre.availLongForceN) {
      if (state.absEnabled) {
        appliedLongForceN = -tyre.availLongForceN * 0.98;
        state.absActive = state.brake > 0.4;
      } else {
        appliedLongForceN = -tyre.availLongForceN * 0.8;
      }
    }

    const rollingN = this.rollingResistanceCoeff * totalNormalN * (vForward >= 0 ? 1 : -1);
    const offTrackDragN = state.isOffTrack ? Math.abs(vForward) * 14 : 0;
    const totalLongForceN = appliedLongForceN - aero.dragN - rollingN - offTrackDragN;

    const longAccel = totalLongForceN / this.massKg;
    let latAccel = 0;
    let yawAccel = 0;

    if (speedAbs > 1.2) {
      const desiredYawRate = (vForward / this.wheelbase) * Math.tan(state.steerAngle);
      const maxYawFromGrip = (tyre.peakMu * totalNormalN) / (this.massKg * Math.max(7, speedAbs));
      const clampedYawRate = Math.max(-maxYawFromGrip, Math.min(maxYawFromGrip, desiredYawRate));

      const yawResponse = state.handbrake ? 8.0 : 14.0;
      yawAccel = (clampedYawRate - state.yawRate) * yawResponse;

      const lateralDampForce = -vLateral * this.massKg * (state.handbrake ? 3.5 : 9.2);
      const corneringForce = tyre.lateralGripForceN * 0.92 + lateralDampForce;
      latAccel = corneringForce / this.massKg;
    } else {
      state.yawRate *= Math.max(0, 1 - dt * 12);
      latAccel = -vLateral * 10;
    }

    const newForward = vForward + longAccel * dt;
    const newLateral = vLateral + latAccel * dt;
    state.yawRate += yawAccel * dt;
    state.heading += state.yawRate * dt;

    if (state.heading > Math.PI) state.heading -= Math.PI * 2;
    if (state.heading < -Math.PI) state.heading += Math.PI * 2;

    const nCos = Math.cos(state.heading);
    const nSin = Math.sin(state.heading);
    state.vx = newForward * nCos - newLateral * nSin;
    state.vz = newForward * nSin + newLateral * nCos;

    if (Math.abs(newForward) < 0.25 && state.throttle < 0.02 && state.brake > 0.1) {
      state.vx = 0;
      state.vz = 0;
    }

    const prevX = state.x;
    const prevZ = state.z;
    state.x += state.vx * dt;
    state.z += state.vz * dt;
    state.distanceDriven += Math.hypot(state.x - prevX, state.z - prevZ);
    state.wheelRotation += (newForward / this.transmission.wheelRadius) * dt;

    this.suspension.step(state, longAccel, latAccel, aero.totalDownforceN, dt);

    // Smooth, Forgiving Elastic Barrier Glide-Bounce (never gets stuck or loses full throttle!)
    let impactSpeed = 0;
    const postProj = trackNav.projectPoint(state.x, state.z, state.trackIndex);
    const barrierHalfWidth = postProj.halfWidth + 13.5; // Wide runoff before barrier
    if (Math.abs(postProj.lateral) > barrierHalfWidth) {
      const sign = postProj.lateral > 0 ? 1 : -1;
      const safeLat = sign * (barrierHalfWidth - 1.2); // Cleanly bounce back inside track
      const sample = trackNav.getPointAtDistance(postProj.s);
      state.x = sample.x + sample.nx * safeLat;
      state.z = sample.z + sample.nz * safeLat;

      const vTangential = state.vx * sample.tx + state.vz * sample.tz;
      const vNormalOut = (state.vx * sample.nx + state.vz * sample.nz) * sign;

      if (vNormalOut > 0) {
        impactSpeed = vNormalOut;
        // Preserve 94% of forward momentum, bounce inward cleanly!
        const keepForward = Math.max(vTangential * 0.94, 0);
        const bounceInward = -sign * Math.max(5.5, Math.min(22, vNormalOut * 0.55));
        state.vx = sample.tx * keepForward + sample.nx * bounceInward;
        state.vz = sample.tz * keepForward + sample.nz * bounceInward;
        if (enduranceMode) {
          this.damageSystem.applyImpact(state, impactSpeed * 0.5);
        }
      }

      // Smoothly realign car heading with track direction so full throttle drives straight out!
      const trackHeading = Math.atan2(sample.tz, sample.tx);
      let hDiff = trackHeading - state.heading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      state.heading += hDiff * 0.55;
      state.yawRate *= 0.25;
    }

    return { impactSpeed };
  }
}

export const POWER_MODES = {
  STANDARD: {
    id: 'STANDARD',
    label: 'STANDARD',
    targetHP: 5000,
    boostTargetBar: 3.4,
    hybridMultiplier: 1.0,
    throttleExponent: 1.0,
    antiLag: 0.25,
    color: '#00e5ff'
  },
  EXTREME: {
    id: 'EXTREME',
    label: 'EXTREME',
    targetHP: 7500,
    boostTargetBar: 4.8,
    hybridMultiplier: 1.35,
    throttleExponent: 0.88,
    antiLag: 0.55,
    color: '#ff9500'
  },
  UNLEASHED: {
    id: 'UNLEASHED',
    label: 'UNLEASHED',
    targetHP: 10000,
    boostTargetBar: 6.2,
    hybridMultiplier: 1.75,
    throttleExponent: 0.78,
    antiLag: 0.9,
    color: '#ff2a55'
  },
  QUALIFYING: {
    id: 'QUALIFYING',
    label: 'QUALIFYING',
    targetHP: 6200,
    boostTargetBar: 4.2,
    hybridMultiplier: 1.25,
    throttleExponent: 0.75,
    antiLag: 0.95,
    color: '#b84dff'
  }
};

export class VehicleState {
  constructor({ id, number, name, isPlayer = false, livery }) {
    this.id = id;
    this.number = number;
    this.name = name;
    this.isPlayer = isPlayer;
    this.livery = livery;

    // Spatial kinematics (world metres, +X forward when heading=0, +Z right)
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.heading = 0; // radians, 0 = +X, positive turns right (+Z) or left (-Z): let's use standard right-handed: heading=0 -> +X, +yaw turns left (-Z)
    this.vx = 0;
    this.vz = 0;
    this.yawRate = 0;

    // Local body-frame velocities
    this.forwardSpeed = 0; // m/s
    this.lateralSpeed = 0; // m/s
    this.speedKmh = 0;
    this.bestSpeedKmh = 0;

    // Controls
    this.throttle = 0;
    this.brake = 0;
    this.steerInput = 0;
    this.steerAngle = 0; // front wheel angle in radians
    this.handbrake = false;
    this.overboostActive = false;

    // Powertrain & Transmission
    this.powerMode = 'STANDARD';
    this.rpmLimit = 14500;
    this.maxPowerCapHP = 10000;
    this.turboBoostConfig = 1.0; // multiplier
    this.hybridAssistConfig = 1.0; // multiplier
    this.rpm = 3200;
    this.gear = 1; // 0 = N, 1..8 = forward, -1 = R
    this.autoTransmission = true;
    this.shiftTimer = 0;
    this.shiftIndicator = false;
    this.downshiftBlip = 0;
    this.boostBar = 0;
    this.hybridLevel = 1.0;
    this.engineTorqueNm = 0;
    this.engineOutputHP = 0;
    this.engineTempC = 88;
    this.oilPressureBar = 5.4;
    this.engineCondition = 1.0;
    this.revLimiterActive = false;
    this.wastegateBlowoff = 0;

    // Braking, Tyres & Aero
    this.brakeBias = 0.56; // 56% front
    this.absEnabled = true;
    this.absActive = false;
    this.tractionControl = true;
    this.brakeTemps = [180, 180, 180, 180]; // FL, FR, RL, RR in C
    this.tyreTemps = [85, 85, 85, 85];
    this.tyreWear = [1, 1, 1, 1];
    this.slipAngle = 0;
    this.slipRatio = 0;
    this.wheelLock = false;
    this.wheelSpinning = false;
    this.wheelRotation = 0;

    this.downforceN = 0;
    this.dragN = 0;
    this.drsActive = false;
    this.airbrakeActive = false;
    this.slipstreamFactor = 0; // 0..1

    // Suspension & Body Attitude
    this.pitch = 0;
    this.roll = 0;
    this.rideHeight = 0.045;
    this.suspensionTravel = [0, 0, 0, 0];

    // Damage
    this.damage = 0; // 0 = pristine, 1 = heavy
    this.aeroDamage = 0;
    this.suspensionDamage = 0;

    // Race Progress
    this.gridPosition = 1;
    this.racePosition = 1;
    this.lap = 1;
    this.completedLaps = 0;
    this.finished = false;
    this.finishTime = 0;
    this.falseStart = false;

    this.trackIndex = 0;
    this.trackS = 0;
    this.lateralOffset = 0;
    this.isOffTrack = false;
    this.currentSector = 0;
    this.nextCheckpoint = 1;
    this.checkpointsPassed = 0;
    this.totalProgress = 0;
    this.distanceDriven = 0;

    this.lapStartTime = 0;
    this.currentLapTime = 0;
    this.lastLapTime = 0;
    this.bestLapTime = 0;
    this.sectorStartTime = 0;
    this.sectorTimes = [0, 0, 0, 0, 0, 0];
    this.lastSectorTime = 0;
  }

  resetForRace(x, z, heading, gridPos, trackS = 0) {
    this.x = x;
    this.y = 0;
    this.z = z;
    this.heading = heading;
    this.vx = 0;
    this.vz = 0;
    this.yawRate = 0;
    this.forwardSpeed = 0;
    this.lateralSpeed = 0;
    this.speedKmh = 0;
    this.throttle = 0;
    this.brake = 0;
    this.steerInput = 0;
    this.steerAngle = 0;
    this.handbrake = false;
    this.overboostActive = false;
    this.rpm = 3400;
    this.gear = 1;
    this.shiftTimer = 0;
    this.boostBar = 0;
    this.hybridLevel = 1.0;
    this.engineTorqueNm = 0;
    this.engineOutputHP = 0;
    this.engineTempC = 88;
    this.oilPressureBar = 5.4;
    this.engineCondition = 1.0;
    this.brakeTemps = [180, 180, 180, 180];
    this.tyreTemps = [85, 85, 85, 85];
    this.tyreWear = [1, 1, 1, 1];
    this.slipAngle = 0;
    this.slipRatio = 0;
    this.wheelLock = false;
    this.wheelSpinning = false;
    this.pitch = 0;
    this.roll = 0;
    this.damage = 0;
    this.aeroDamage = 0;
    this.suspensionDamage = 0;
    this.gridPosition = gridPos;
    this.racePosition = gridPos;
    this.lap = 1;
    this.completedLaps = 0;
    this.finished = false;
    this.finishTime = 0;
    this.falseStart = false;
    this.trackS = trackS;
    this.trackIndex = 0;
    this.lateralOffset = 0;
    this.isOffTrack = false;
    this.currentSector = 0;
    this.nextCheckpoint = 1;
    this.checkpointsPassed = 0;
    this.totalProgress = 0;
    this.distanceDriven = 0;
    this.lapStartTime = 0;
    this.currentLapTime = 0;
    this.lastLapTime = 0;
    this.bestLapTime = 0;
    this.sectorStartTime = 0;
    this.sectorTimes = [0, 0, 0, 0, 0, 0];
    this.lastSectorTime = 0;
  }
}

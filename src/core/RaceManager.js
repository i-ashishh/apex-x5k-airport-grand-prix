import { VehicleState } from '../vehicle/VehicleState.js';
import { VehicleDynamics } from '../vehicle/VehicleDynamics.js';
import { VehicleAnimation } from '../vehicle/VehicleAnimation.js';
import { RaceGrid } from '../racing/RaceGrid.js';
import { CheckpointManager } from '../racing/CheckpointManager.js';
import { LapManager } from '../racing/LapManager.js';
import { RaceProgress } from '../racing/RaceProgress.js';
import { CollisionSystem } from '../racing/CollisionSystem.js';
import { AIDriver } from '../ai/AIDriver.js';
import { RaceController, RACE_MODES } from '../racing/RaceController.js';

export class RaceManager {
  constructor({ scene, eventManager, trackNav, carBuilder, airportWorld, audioManager, sparks }) {
    this.scene = scene;
    this.events = eventManager;
    this.trackNav = trackNav;
    this.carBuilder = carBuilder;
    this.world = airportWorld;
    this.audio = audioManager;
    this.sparks = sparks;

    this.dynamics = new VehicleDynamics();
    this.animation = new VehicleAnimation();
    this.grid = new RaceGrid();
    this.checkpoints = new CheckpointManager(trackNav);
    this.lapManager = new LapManager(3);
    this.progress = new RaceProgress(trackNav);
    this.collisions = new CollisionSystem(this.dynamics.damageSystem);
    this.controller = new RaceController(eventManager, audioManager, airportWorld);

    this.vehicles = [];
    this.visuals = new Map();
    this.aiDrivers = new Map();
    this.playerState = null;

    this.settings = {
      mode: 'CLASSIC_GP',
      laps: 3,
      difficulty: 'NORMAL',
      powerMode: 'STANDARD',
      maxPowerCapHP: 10000,
      rpmLimit: 14500,
      turboBoostConfig: 1.0,
      hybridAssistConfig: 1.0,
      autoTransmission: true,
      unequalPowerAI: false,
      aiPowerMultiplier: 1.0
    };

    this.sessionHistory = this._loadHistory();
    this._spawnAllCars();
  }

  _loadHistory() {
    try {
      const raw = localStorage.getItem('apex_x5k_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  _saveHistory(entry) {
    this.sessionHistory.unshift(entry);
    this.sessionHistory = this.sessionHistory.slice(0, 12);
    try {
      localStorage.setItem('apex_x5k_history', JSON.stringify(this.sessionHistory));
    } catch {
      // Ignore storage restrictions
    }
  }

  _spawnAllCars() {
    const slots = this.grid.getGridSlots(this.trackNav);
    for (const slot of slots) {
      const isPlayer = slot.carNumber === 3;
      const state = new VehicleState({
        id: `car_${slot.carNumber}`,
        number: slot.carNumber,
        name: slot.livery.name,
        isPlayer,
        livery: slot.livery
      });
      state.resetForRace(slot.x, slot.z, slot.heading, slot.gridPos, slot.s);
      this.vehicles.push(state);
      if (isPlayer) this.playerState = state;

      const visual = this.carBuilder.buildCar(slot.livery);
      this.scene.add(visual.root);
      this.visuals.set(state.id, visual);
      this.animation.update(visual, state, 0.016);

      if (!isPlayer) {
        this.aiDrivers.set(state.id, new AIDriver(slot.carNumber, this.settings.difficulty));
      }
    }
  }

  startSession(customSettings = {}) {
    Object.assign(this.settings, customSettings);
    const modeCfg = RACE_MODES[this.settings.mode] || RACE_MODES.CLASSIC_GP;
    const totalLaps = modeCfg.isRace ? this.settings.laps : 99;

    this.lapManager.setTotalLaps(totalLaps);
    this.dynamics.damageSystem.setMode(true, modeCfg.endurance ? 1.25 : 0.45);

    const slots = this.grid.getGridSlots(this.trackNav);
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const slot = slots[i];
      v.resetForRace(slot.x, slot.z, slot.heading, slot.gridPos, slot.s);
      v.powerMode = this.settings.powerMode;
      v.maxPowerCapHP = this.settings.maxPowerCapHP;
      v.rpmLimit = this.settings.rpmLimit;
      v.turboBoostConfig = this.settings.turboBoostConfig;
      v.hybridAssistConfig = this.settings.hybridAssistConfig;
      v.autoTransmission = v.isPlayer ? this.settings.autoTransmission : true;

      if (!v.isPlayer && this.settings.unequalPowerAI) {
        v.maxPowerCapHP = Math.round(this.settings.maxPowerCapHP * this.settings.aiPowerMultiplier);
      }

      const activeInMode = v.isPlayer || modeCfg.hasAI;
      const vis = this.visuals.get(v.id);
      if (vis) {
        vis.root.visible = activeInMode;
        this.animation.update(vis, v, 0.016);
      }

      const ai = this.aiDrivers.get(v.id);
      if (ai) {
        ai.setDifficulty(this.settings.difficulty);
        ai.reset();
      }
    }

    this.controller.startCountdown(modeCfg);
  }

  resetPlayerToTrack() {
    if (!this.playerState) return;
    const pt = this.trackNav.getPointAtDistance(this.playerState.trackS);
    this.playerState.x = pt.x;
    this.playerState.z = pt.z;
    this.playerState.heading = Math.atan2(pt.tz, pt.tx);
    this.playerState.vx = 0;
    this.playerState.vz = 0;
    this.playerState.yawRate = 0;
    this.playerState.forwardSpeed = 0;
    this.playerState.lateralSpeed = 0;
  }

  applyPowerMode(modeKey) {
    this.settings.powerMode = modeKey;
    for (const v of this.vehicles) {
      v.powerMode = modeKey;
    }
  }

  getActiveVehicles() {
    const modeCfg = RACE_MODES[this.settings.mode] || RACE_MODES.CLASSIC_GP;
    return modeCfg.hasAI ? this.vehicles : [this.playerState];
  }

  stepPhysics(dt, playerControls) {
    if (this.controller.phase === 'MENU' || this.controller.phase === 'PAUSED' || this.controller.phase === 'FINISHED') {
      return;
    }

    const activeVehicles = this.getActiveVehicles();
    const raceActive = this.controller.step(dt, this.playerState);
    const enduranceMode = Boolean((RACE_MODES[this.settings.mode] || {}).endurance);

    // 1. Update player & AI inputs
    for (const v of activeVehicles) {
      if (v.isPlayer) {
        v.throttle = playerControls.throttle;
        v.brake = playerControls.brake;
        v.steerInput = playerControls.steer;
        v.handbrake = playerControls.handbrake;
        v.overboostActive = playerControls.overboost;
      } else {
        const ai = this.aiDrivers.get(v.id);
        if (ai) {
          if (v.finished) {
            v.throttle = 0.2;
            v.brake = 0.3;
          } else {
            ai.update(v, activeVehicles, this.trackNav, dt, raceActive, this.controller.raceTime);
          }
        }
      }
    }

    // 2. Step vehicle dynamics
    for (const v of activeVehicles) {
      const res = this.dynamics.step(v, dt, this.trackNav, { raceActive, enduranceMode });
      if (res.impactSpeed > 8) {
        this.sparks.emitBurst(v.x, 0.35, v.z, 10);
        if (v.isPlayer) this.audio.playCollision(Math.min(1, res.impactSpeed / 40));
      }
    }

    // 3. Car-to-car collisions & slipstream drafting
    if (raceActive && activeVehicles.length > 1) {
      const colEvents = this.collisions.step(activeVehicles, this.trackNav);
      for (const ce of colEvents) {
        this.sparks.emitBurst(ce.x, 0.35, ce.z, 14);
        if (ce.carA === 3 || ce.carB === 3) {
          this.audio.playCollision(ce.intensity);
        }
      }
    }

    // 4. Checkpoints, laps & race standings
    if (raceActive) {
      for (const v of activeVehicles) {
        const prevSec = v.currentSector;
        const cpEvt = this.checkpoints.update(v);
        const lapEvt = this.lapManager.update(v, this.controller.raceTime, cpEvt, this.controller.modeConfig.isRace);

        if (v.currentSector !== prevSec) {
          const secTime = this.controller.raceTime - v.sectorStartTime;
          v.sectorTimes[prevSec] = secTime;
          v.lastSectorTime = secTime;
          v.sectorStartTime = this.controller.raceTime;
        }

        if (lapEvt && lapEvt.type === 'RACE_FINISH' && v.isPlayer) {
          const standings = this.progress.updateStandings(activeVehicles);
          this._saveHistory({
            date: new Date().toLocaleTimeString(),
            mode: this.controller.modeConfig.label,
            position: v.racePosition,
            totalCars: activeVehicles.length,
            bestLap: v.bestLapTime,
            totalTime: v.finishTime,
            bestSpeed: Math.round(v.bestSpeedKmh)
          });
          this.controller.finishRace(standings);
          break;
        }
      }

      this.progress.updateStandings(activeVehicles);
    }
  }

  updateVisuals(dt) {
    const activeVehicles = this.getActiveVehicles();
    for (const v of activeVehicles) {
      const vis = this.visuals.get(v.id);
      if (vis) this.animation.update(vis, v, dt);
    }
  }
}

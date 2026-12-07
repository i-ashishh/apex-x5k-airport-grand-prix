import * as THREE from 'three';
import { EventManager } from './EventManager.js';
import { SimulationClock } from './SimulationClock.js';
import { RaceManager } from './RaceManager.js';
import { TrackNavigation } from '../racing/TrackNavigation.js';
import { FormulaCarBuilder } from '../vehicle/FormulaCarBuilder.js';
import { AirportWorld } from '../environment/AirportWorld.js';
import { AudioManager } from '../audio/AudioManager.js';
import { CAMERA_MODES, ChaseCamera } from '../camera/ChaseCamera.js';
import { CockpitCamera } from '../camera/CockpitCamera.js';
import { CinematicCamera } from '../camera/CinematicCamera.js';
import { ReplayCamera } from '../camera/ReplayCamera.js';
import { Smoke } from '../effects/Smoke.js';
import { Sparks } from '../effects/Sparks.js';
import { SpeedEffects } from '../effects/SpeedEffects.js';
import { Controls } from '../ui/Controls.js';
import { RaceHUD } from '../ui/RaceHUD.js';
import { Minimap } from '../ui/Minimap.js';
import { StartGrid } from '../ui/StartGrid.js';
import { ResultsScreen } from '../ui/ResultsScreen.js';
import { Settings } from '../ui/Settings.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.events = new EventManager();
    this.clock = new SimulationClock(1 / 120, 0.05, 8);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.25, 6500);

    this.trackNav = new TrackNavigation();
    this.carBuilder = new FormulaCarBuilder();
    this.airportWorld = new AirportWorld(this.scene, this.renderer, this.trackNav);
    this.airportWorld.build();

    this.audio = new AudioManager();
    this.smoke = new Smoke(this.scene);
    this.sparks = new Sparks(this.scene);
    this.speedEffects = new SpeedEffects();

    this.raceManager = new RaceManager({
      scene: this.scene,
      eventManager: this.events,
      trackNav: this.trackNav,
      carBuilder: this.carBuilder,
      airportWorld: this.airportWorld,
      audioManager: this.audio,
      sparks: this.sparks
    });

    this.cameraIndex = 0;
    this.chaseCam = new ChaseCamera();
    this.cockpitCam = new CockpitCamera();
    this.cinematicCam = new CinematicCamera();
    this.replayCam = new ReplayCamera();
    this.chaseCam.reset(this.raceManager.playerState);

    this.controls = new Controls(this.events);
    this.hud = new RaceHUD();
    this.minimap = new Minimap(this.trackNav);

    this.startGrid = new StartGrid((cfg) => this.launchRace(cfg));
    this.resultsScreen = new ResultsScreen(
      () => this.launchRace(this.startGrid.getSelectedConfig()),
      () => {
        this.resultsScreen.hide();
        this.raceManager.controller.phase = 'MENU';
        this.startGrid.show();
      }
    );
    this.settings = new Settings({
      raceManager: this.raceManager,
      audioManager: this.audio,
      airportWorld: this.airportWorld,
      smoke: this.smoke,
      sparks: this.sparks,
      speedEffects: this.speedEffects,
      controls: this.controls,
      onResume: () => this.togglePause(false)
    });

    this._bindEvents();
    this._bindQuickButtons();
    this._onResize();
    this._rafId = null;
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._onResize());

    this.events.on('input:camera', () => this.cycleCamera());
    this.events.on('input:reset', () => this.raceManager.resetPlayerToTrack());
    this.events.on('input:pause', () => {
      const phase = this.raceManager.controller.phase;
      if (phase === 'RACING' || phase === 'COUNTDOWN') this.togglePause(true);
      else if (phase === 'PAUSED') this.togglePause(false);
    });
    this.events.on('input:upshift', () => {
      if (this.raceManager.playerState && !this.raceManager.playerState.autoTransmission) {
        this.raceManager.dynamics.transmission.upshift(this.raceManager.playerState);
      }
    });
    this.events.on('input:downshift', () => {
      if (this.raceManager.playerState && !this.raceManager.playerState.autoTransmission) {
        this.raceManager.dynamics.transmission.downshift(this.raceManager.playerState);
      }
    });

    this.events.on('race:countdown', ({ lights, text }) => {
      this.hud.setCountdown(lights, text, true);
    });
    this.events.on('race:started', ({ falseStart }) => {
      this.hud.triggerLightsOut();
      if (falseStart) {
        this.hud.showWarning('FALSE START DETECTED!', 2.4);
      }
    });
    this.events.on('race:finished', ({ standings }) => {
      this.resultsScreen.show(standings, this.raceManager.sessionHistory);
    });
  }

  _bindQuickButtons() {
    const camBtn = document.getElementById('btn-cam-switch');
    if (camBtn) camBtn.addEventListener('click', () => this.cycleCamera());

    const pauseBtn = document.getElementById('btn-pause-toggle');
    if (pauseBtn) pauseBtn.addEventListener('click', () => this.togglePause());

    const muteBtn = document.getElementById('btn-mute-toggle');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        this.audio.unlock();
        const next = !this.audio.muted;
        this.audio.setMuted(next);
        muteBtn.textContent = next ? 'UNMUTE' : 'AUDIO';
      });
    }

    document.querySelectorAll('[data-power-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-power-mode');
        this.raceManager.applyPowerMode(mode);
        document.querySelectorAll('[data-power-mode]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    // Mobile touch buttons
    const bindHold = (id, field) => {
      const el = document.getElementById(id);
      if (!el) return;
      const setVal = (v) => {
        if (field === 'handbrake' || field === 'overboost') this.controls.touch[field] = Boolean(v);
        else this.controls.touch[field] = v ? 1 : 0;
      };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.audio.unlock(); setVal(true); });
      el.addEventListener('pointerup', () => setVal(false));
      el.addEventListener('pointercancel', () => setVal(false));
      el.addEventListener('pointerleave', () => setVal(false));
    };
    bindHold('touch-left', 'left');
    bindHold('touch-right', 'right');
    bindHold('touch-throttle', 'throttle');
    bindHold('touch-brake', 'brake');
    bindHold('touch-boost', 'overboost');
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.speedEffects.resize(w, h);
  }

  cycleCamera() {
    this.cameraIndex = (this.cameraIndex + 1) % CAMERA_MODES.length;
    const mode = CAMERA_MODES[this.cameraIndex];
    this.hud.showWarning(`CAMERA: ${mode.label}`, 1.2);
  }

  togglePause(forcePause = null) {
    const ctrl = this.raceManager.controller;
    const shouldPause = forcePause !== null ? forcePause : ctrl.phase !== 'PAUSED';
    if (shouldPause && (ctrl.phase === 'RACING' || ctrl.phase === 'COUNTDOWN')) {
      this._prePausePhase = ctrl.phase;
      ctrl.phase = 'PAUSED';
      this.clock.setPaused(true);
      this.settings.show();
    } else if (!shouldPause && ctrl.phase === 'PAUSED') {
      ctrl.phase = this._prePausePhase || 'RACING';
      this.clock.setPaused(false);
      this.settings.hide();
    }
  }

  launchRace(config) {
    this.audio.unlock();
    this.startGrid.hide();
    this.resultsScreen.hide();
    this.settings.hide();
    this.clock.setPaused(false);
    this.raceManager.startSession(config);
    this.chaseCam.reset(this.raceManager.playerState);

    // Sync active power mode pill
    document.querySelectorAll('[data-power-mode]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-power-mode') === config.powerMode);
    });
  }

  start() {
    const loop = (now) => {
      this._rafId = requestAnimationFrame(loop);

      const playerInput = this.controls.poll();
      const { frameDt } = this.clock.tick(now, (fixedDt) => {
        this.raceManager.stepPhysics(fixedDt, playerInput);
      });

      const dt = Math.max(0.001, frameDt || 0.016);
      const player = this.raceManager.playerState;
      const activeVehicles = this.raceManager.getActiveVehicles();

      this.raceManager.updateVisuals(dt);
      this.airportWorld.update(player);
      this.smoke.update(activeVehicles, dt);
      this.sparks.update(dt);
      this.speedEffects.update(player ? player.speedKmh : 0, player ? player.overboostActive : false, dt);

      const camMode = CAMERA_MODES[this.cameraIndex];
      if (player) {
        if (camMode.id === 'COCKPIT') this.cockpitCam.update(this.camera, player, dt);
        else if (camMode.id === 'CINEMATIC') this.cinematicCam.update(this.camera, player, dt);
        else if (camMode.id === 'REPLAY') this.replayCam.update(this.camera, player, this.trackNav, dt);
        else this.chaseCam.update(this.camera, player, camMode.id, dt);
      }

      const aiCars = activeVehicles.filter(v => !v.isPlayer);
      this.audio.update(player, aiCars);
      this.hud.update(player, activeVehicles, this.raceManager.controller, this.raceManager.settings.laps, camMode.label, dt);
      this.minimap.render(activeVehicles);

      this.renderer.render(this.scene, this.camera);
    };

    this._rafId = requestAnimationFrame(loop);
  }
}

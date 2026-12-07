import { POWER_MODES } from '../vehicle/VehicleState.js';

export class RaceHUD {
  constructor() {
    this.el = {
      hud: document.getElementById('race-hud'),
      pos: document.getElementById('hud-position'),
      lap: document.getElementById('hud-lap'),
      timer: document.getElementById('hud-timer'),
      sector: document.getElementById('hud-sector'),
      lightsWrap: document.getElementById('hud-start-lights'),
      lights: Array.from(document.querySelectorAll('#hud-start-lights .start-bulb')),
      countdownText: document.getElementById('hud-countdown-text'),
      warning: document.getElementById('hud-warning'),
      speed: document.getElementById('hud-speed'),
      bestSpeed: document.getElementById('hud-best-speed'),
      lapDiff: document.getElementById('hud-lap-diff'),
      gear: document.getElementById('hud-gear'),
      rpmVal: document.getElementById('hud-rpm-val'),
      rpmArc: document.getElementById('hud-rpm-arc'),
      shiftLight: document.getElementById('hud-shift-light'),
      throttleBar: document.getElementById('hud-throttle-bar'),
      brakeBar: document.getElementById('hud-brake-bar'),
      powerMode: document.getElementById('hud-power-mode'),
      boostBar: document.getElementById('hud-boost-bar'),
      cameraLabel: document.getElementById('hud-camera-label'),
      // Telemetry panel
      telHp: document.getElementById('tel-hp'),
      telTorque: document.getElementById('tel-torque'),
      telEngTemp: document.getElementById('tel-eng-temp'),
      telBoost: document.getElementById('tel-boost'),
      telTyreTemps: document.getElementById('tel-tyre-temps'),
      telBrakeTemps: document.getElementById('tel-brake-temps'),
      telDistance: document.getElementById('tel-distance'),
      telLapTime: document.getElementById('tel-lap-time'),
      telOil: document.getElementById('tel-oil'),
      telCond: document.getElementById('tel-cond'),
      standingsList: document.getElementById('hud-standings-list')
    };
    this.warningTimer = 0;
  }

  formatTime(sec) {
    if (!sec || sec < 0) return '00:00.00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const cs = Math.floor((sec * 100) % 100);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  showWarning(msg, duration = 1.6) {
    if (!this.el.warning) return;
    this.el.warning.textContent = msg;
    this.el.warning.classList.remove('hidden');
    this.warningTimer = duration;
  }

  setCountdown(lightsLit, text, showLights = true) {
    if (this.el.lightsWrap) {
      this.el.lightsWrap.classList.toggle('hidden', !showLights);
    }
    this.el.lights.forEach((b, idx) => {
      b.classList.toggle('lit', idx < lightsLit);
      b.classList.remove('green');
    });
    if (this.el.countdownText) {
      this.el.countdownText.textContent = text;
      this.el.countdownText.classList.toggle('hidden', !text);
    }
  }

  triggerLightsOut() {
    this.el.lights.forEach(b => {
      b.classList.remove('lit');
      b.classList.add('green');
    });
    if (this.el.countdownText) {
      this.el.countdownText.textContent = 'LIGHTS OUT — GO!';
      this.el.countdownText.classList.remove('hidden');
    }
    setTimeout(() => {
      if (this.el.lightsWrap) this.el.lightsWrap.classList.add('hidden');
      if (this.el.countdownText) this.el.countdownText.classList.add('hidden');
    }, 1200);
  }

  update(player, allVehicles, controller, totalLaps, cameraLabel, dt) {
    if (!player) return;

    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0 && this.el.warning) {
        this.el.warning.classList.add('hidden');
      }
    } else if (player.isOffTrack) {
      this.showWarning('OFF TRACK — REDUCED GRIP', 0.25);
    } else if (player.slipstreamFactor > 0.35) {
      this.showWarning('SLIPSTREAM ACTIVE', 0.25);
    }

    const totalCars = allVehicles.length;
    if (this.el.pos) this.el.pos.textContent = `P${player.racePosition}/${totalCars}`;
    if (this.el.lap) {
      this.el.lap.textContent = controller.modeConfig.isRace
        ? `LAP ${Math.min(player.lap, totalLaps)}/${totalLaps}`
        : `PRACTICE`;
    }
    if (this.el.timer) this.el.timer.textContent = this.formatTime(controller.raceTime);
    if (this.el.sector) {
      this.el.sector.textContent = `S${player.currentSector + 1} · ${this.formatTime(player.lastSectorTime)}`;
    }

    if (this.el.speed) this.el.speed.textContent = String(Math.round(player.speedKmh));
    if (this.el.bestSpeed) this.el.bestSpeed.textContent = `BEST ${Math.round(player.bestSpeedKmh)} KM/H`;
    if (this.el.lapDiff) {
      this.el.lapDiff.textContent = player.bestLapTime > 0
        ? `BEST LAP ${this.formatTime(player.bestLapTime)}`
        : `LAP ${this.formatTime(player.currentLapTime)}`;
    }

    if (this.el.gear) this.el.gear.textContent = player.gear === 0 ? 'N' : String(player.gear);
    if (this.el.rpmVal) this.el.rpmVal.textContent = `${Math.round(player.rpm).toLocaleString()} RPM`;

    // SVG Arc Tachometer (circumference ~ 283)
    if (this.el.rpmArc) {
      const ratio = Math.max(0, Math.min(1, player.rpm / player.rpmLimit));
      const maxDash = 220;
      this.el.rpmArc.style.strokeDashoffset = String(maxDash * (1 - ratio));
      this.el.rpmArc.style.stroke = ratio > 0.9 ? '#ff2a55' : ratio > 0.72 ? '#ff9500' : '#00e5ff';
    }
    if (this.el.shiftLight) {
      this.el.shiftLight.classList.toggle('active', player.shiftIndicator);
    }

    if (this.el.throttleBar) this.el.throttleBar.style.width = `${Math.round(player.throttle * 100)}%`;
    if (this.el.brakeBar) this.el.brakeBar.style.width = `${Math.round(player.brake * 100)}%`;

    const pm = POWER_MODES[player.powerMode] || POWER_MODES.STANDARD;
    if (this.el.powerMode) {
      this.el.powerMode.textContent = player.overboostActive && player.powerMode !== 'UNLEASHED'
        ? `${pm.label} + OVERBOOST`
        : pm.label;
      this.el.powerMode.style.color = pm.color;
    }
    if (this.el.boostBar) {
      const boostPct = Math.min(100, (player.boostBar / 6.2) * 100);
      this.el.boostBar.style.width = `${Math.round(boostPct)}%`;
    }
    if (this.el.cameraLabel) this.el.cameraLabel.textContent = cameraLabel;

    // Telemetry
    if (this.el.telHp) this.el.telHp.textContent = `${Math.round(player.engineOutputHP).toLocaleString()} HP`;
    if (this.el.telTorque) this.el.telTorque.textContent = `${Math.round(player.engineTorqueNm)} Nm`;
    if (this.el.telEngTemp) this.el.telEngTemp.textContent = `${Math.round(player.engineTempC)} °C`;
    if (this.el.telBoost) this.el.telBoost.textContent = `${player.boostBar.toFixed(2)} bar`;
    if (this.el.telOil) this.el.telOil.textContent = `${player.oilPressureBar.toFixed(1)} bar`;
    if (this.el.telCond) this.el.telCond.textContent = `${Math.round(player.engineCondition * 100)}%`;
    if (this.el.telTyreTemps) {
      this.el.telTyreTemps.textContent = player.tyreTemps.map(t => Math.round(t)).join('/') + '°C';
    }
    if (this.el.telBrakeTemps) {
      this.el.telBrakeTemps.textContent = player.brakeTemps.map(t => Math.round(t)).join('/') + '°C';
    }
    if (this.el.telDistance) this.el.telDistance.textContent = `${(player.distanceDriven / 1000).toFixed(2)} km`;
    if (this.el.telLapTime) this.el.telLapTime.textContent = this.formatTime(player.currentLapTime);

    // Live 4-Car Standings Ticker
    if (this.el.standingsList) {
      const sorted = [...allVehicles].sort((a, b) => a.racePosition - b.racePosition);
      this.el.standingsList.innerHTML = sorted
        .map(v => `
          <div class="standing-row ${v.isPlayer ? 'is-player' : ''}">
            <span class="st-pos">P${v.racePosition}</span>
            <span class="st-dot" style="background:${v.livery.accent}"></span>
            <span class="st-name">#${v.livery.number} ${v.name}</span>
            <span class="st-spd">${Math.round(v.speedKmh)} km/h</span>
          </div>
        `)
        .join('');
    }
  }
}

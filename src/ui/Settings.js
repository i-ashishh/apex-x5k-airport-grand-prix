export class Settings {
  constructor({ raceManager, audioManager, airportWorld, smoke, sparks, speedEffects, controls, onResume }) {
    this.overlay = document.getElementById('settings-overlay');
    this.raceManager = raceManager;
    this.audio = audioManager;
    this.world = airportWorld;
    this.smoke = smoke;
    this.sparks = sparks;
    this.speedEffects = speedEffects;
    this.controls = controls;
    this.onResume = onResume;

    this._bind();
  }

  _bind() {
    const resumeBtn = document.getElementById('btn-resume-race');
    if (resumeBtn) resumeBtn.addEventListener('click', () => this.onResume());

    const bindRange = (id, labelId, cb, fmt = v => v) => {
      const el = document.getElementById(id);
      const lbl = document.getElementById(labelId);
      if (!el) return;
      el.addEventListener('input', () => {
        const val = Number(el.value);
        if (lbl) lbl.textContent = fmt(val);
        cb(val);
      });
    };

    bindRange('set-master-vol', 'val-master-vol', v => this.audio.setVolume('master', v / 100), v => `${v}%`);
    bindRange('set-engine-vol', 'val-engine-vol', v => this.audio.setVolume('engine', v / 100), v => `${v}%`);
    bindRange('set-effects-vol', 'val-effects-vol', v => this.audio.setVolume('effects', v / 100), v => `${v}%`);
    bindRange('set-ambient-vol', 'val-ambient-vol', v => this.audio.setVolume('ambient', v / 100), v => `${v}%`);
    bindRange('set-max-hp', 'val-max-hp', v => {
      this.raceManager.settings.maxPowerCapHP = v;
      this.raceManager.vehicles.forEach(car => { car.maxPowerCapHP = v; });
    }, v => `${v.toLocaleString()} HP`);
    bindRange('set-rpm-limit', 'val-rpm-limit', v => {
      this.raceManager.settings.rpmLimit = v;
      this.raceManager.vehicles.forEach(car => { car.rpmLimit = v; });
    }, v => `${v.toLocaleString()} RPM`);
    bindRange('set-deadzone', 'val-deadzone', v => this.controls.setDeadzone(v / 100), v => `${v}%`);

    const muteEl = document.getElementById('set-mute');
    if (muteEl) muteEl.addEventListener('change', () => this.audio.setMuted(muteEl.checked));

    const transEl = document.getElementById('set-auto-trans');
    if (transEl) {
      transEl.addEventListener('change', () => {
        this.raceManager.settings.autoTransmission = transEl.checked;
        if (this.raceManager.playerState) {
          this.raceManager.playerState.autoTransmission = transEl.checked;
        }
      });
    }

    const gfxEl = document.getElementById('set-graphics');
    if (gfxEl) gfxEl.addEventListener('change', () => this.world.applyQualityPreset(gfxEl.value));

    const reducedEl = document.getElementById('set-reduced-effects');
    if (reducedEl) {
      reducedEl.addEventListener('change', () => {
        const off = reducedEl.checked;
        this.smoke.enabled = !off;
        this.sparks.enabled = !off;
        this.speedEffects.setEnabled(!off);
      });
    }

    const unequalEl = document.getElementById('set-unequal-ai');
    if (unequalEl) {
      unequalEl.addEventListener('change', () => {
        this.raceManager.settings.unequalPowerAI = unequalEl.checked;
      });
    }
  }

  show() {
    if (this.overlay) this.overlay.classList.remove('hidden');
  }

  hide() {
    if (this.overlay) this.overlay.classList.add('hidden');
  }
}

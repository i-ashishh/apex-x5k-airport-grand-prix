export class StartGrid {
  constructor(onLaunch) {
    this.overlay = document.getElementById('start-overlay');
    this.launchBtn = document.getElementById('btn-launch-race');
    this.modeSelect = document.getElementById('cfg-mode');
    this.lapsSelect = document.getElementById('cfg-laps');
    this.diffSelect = document.getElementById('cfg-difficulty');
    this.powerSelect = document.getElementById('cfg-power-mode');

    if (this.launchBtn) {
      this.launchBtn.addEventListener('click', () => {
        onLaunch(this.getSelectedConfig());
      });
    }
  }

  getSelectedConfig() {
    return {
      mode: this.modeSelect ? this.modeSelect.value : 'CLASSIC_GP',
      laps: this.lapsSelect ? Number(this.lapsSelect.value) : 3,
      difficulty: this.diffSelect ? this.diffSelect.value : 'NORMAL',
      powerMode: this.powerSelect ? this.powerSelect.value : 'STANDARD'
    };
  }

  show() {
    if (this.overlay) this.overlay.classList.remove('hidden');
  }

  hide() {
    if (this.overlay) this.overlay.classList.add('hidden');
  }
}

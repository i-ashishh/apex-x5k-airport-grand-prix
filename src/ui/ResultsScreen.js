export class ResultsScreen {
  constructor(onRestart, onMainMenu) {
    this.overlay = document.getElementById('results-overlay');
    this.title = document.getElementById('results-title');
    this.tableBody = document.getElementById('results-table-body');
    this.historyBody = document.getElementById('results-history-body');

    const btnRestart = document.getElementById('btn-race-again');
    const btnMenu = document.getElementById('btn-back-menu');
    if (btnRestart) btnRestart.addEventListener('click', onRestart);
    if (btnMenu) btnMenu.addEventListener('click', onMainMenu);
  }

  _fmt(sec) {
    if (!sec || sec <= 0) return '—';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const cs = Math.floor((sec * 100) % 100);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  show(standings, history) {
    if (!this.overlay) return;
    const winner = standings[0];
    if (this.title && winner) {
      this.title.textContent = winner.isPlayer
        ? 'VICTORY — P1 AT APEX SPEEDPORT!'
        : `RACE COMPLETE — WINNER: #${winner.livery.number} ${winner.name}`;
    }

    if (this.tableBody) {
      this.tableBody.innerHTML = standings
        .map(v => `
          <tr class="${v.isPlayer ? 'player-row' : ''}">
            <td>P${v.racePosition}</td>
            <td>#${v.livery.number} ${v.name}</td>
            <td>${v.finished ? this._fmt(v.finishTime) : 'RUNNING'}</td>
            <td>${this._fmt(v.bestLapTime)}</td>
            <td>${Math.round(v.bestSpeedKmh)} km/h</td>
          </tr>
        `)
        .join('');
    }

    if (this.historyBody) {
      this.historyBody.innerHTML = (history || [])
        .slice(0, 5)
        .map(h => `
          <tr>
            <td>${h.date}</td>
            <td>${h.mode}</td>
            <td>P${h.position}/${h.totalCars}</td>
            <td>${this._fmt(h.bestLap)}</td>
            <td>${h.bestSpeed} km/h</td>
          </tr>
        `)
        .join('');
    }

    this.overlay.classList.remove('hidden');
  }

  hide() {
    if (this.overlay) this.overlay.classList.add('hidden');
  }
}

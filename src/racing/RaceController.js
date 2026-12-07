export const RACE_MODES = {
  CLASSIC_GP: { id: 'CLASSIC_GP', label: 'CLASSIC GRAND PRIX', defaultLaps: 3, hasAI: true, endurance: false, isRace: true },
  SPRINT: { id: 'SPRINT', label: 'SPRINT RACE', defaultLaps: 1, hasAI: true, endurance: false, isRace: true },
  ENDURANCE: { id: 'ENDURANCE', label: 'ENDURANCE RUN', defaultLaps: 5, hasAI: true, endurance: true, isRace: true },
  TIME_TRIAL: { id: 'TIME_TRIAL', label: 'TIME TRIAL', defaultLaps: 3, hasAI: false, endurance: false, isRace: true },
  PRACTICE: { id: 'PRACTICE', label: 'PRACTICE', defaultLaps: 99, hasAI: false, endurance: false, isRace: false }
};

export class RaceController {
  constructor(eventManager, audioManager, airportWorld) {
    this.events = eventManager;
    this.audio = audioManager;
    this.world = airportWorld;

    this.phase = 'MENU'; // MENU | COUNTDOWN | RACING | PAUSED | FINISHED
    this.countdownTimer = 0;
    this.lastLitLights = -1;
    this.raceTime = 0;
    this.modeConfig = RACE_MODES.CLASSIC_GP;
  }

  startCountdown(modeConfig) {
    this.modeConfig = modeConfig;
    this.raceTime = 0;
    this.lastLitLights = 0;

    if (!modeConfig.isRace) {
      this.phase = 'RACING';
      this.world.setStartLights(0, true);
      this.events.emit('race:started', { mode: modeConfig });
      return;
    }

    this.phase = 'COUNTDOWN';
    this.countdownTimer = 0;
    this.world.setStartLights(0, false);
    this.audio.playIgnition();
    this.events.emit('race:countdown', { lights: 0, text: 'GRID READY' });
  }

  step(dt, playerState) {
    if (this.phase === 'COUNTDOWN') {
      this.countdownTimer += dt;
      // 0..5s: 1 red light per second, then 0.6s hold, then lights out!
      const lit = Math.min(5, Math.floor(this.countdownTimer));
      if (lit !== this.lastLitLights && lit >= 1 && lit <= 5) {
        this.lastLitLights = lit;
        this.world.setStartLights(lit, false);
        this.audio.playCountdownBeep(false);
        this.events.emit('race:countdown', { lights: lit, text: `LIGHTS ${lit}/5` });
      }

      // Optional false-start warning if player holds throttle > 0.85 when lights >= 4
      if (playerState && lit >= 3 && playerState.throttle > 0.85 && !playerState.falseStart) {
        playerState.falseStart = true;
      }

      if (this.countdownTimer >= 5.6) {
        this.phase = 'RACING';
        this.world.setStartLights(0, true);
        this.audio.playCountdownBeep(true);
        this.events.emit('race:started', { mode: this.modeConfig, falseStart: playerState?.falseStart });
      }
      return false;
    }

    if (this.phase === 'RACING') {
      this.raceTime += dt;
      return true;
    }

    return false;
  }

  finishRace(standings) {
    this.phase = 'FINISHED';
    this.events.emit('race:finished', { standings, raceTime: this.raceTime });
  }
}

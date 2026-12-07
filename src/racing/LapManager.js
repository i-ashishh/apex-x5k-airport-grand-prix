export class LapManager {
  constructor(totalLaps = 3) {
    this.totalLaps = totalLaps;
  }

  setTotalLaps(laps) {
    this.totalLaps = Math.max(1, laps);
  }

  update(state, raceTime, checkpointEvent, isRaceMode = true) {
    if (state.finished) return null;

    state.currentLapTime = raceTime - state.lapStartTime;

    if (checkpointEvent && checkpointEvent.crossedStartFinish) {
      // Only count a lap if all checkpoints in the loop were cleared
      if (state.checkpointsPassed >= 10) {
        const lapDuration = raceTime - state.lapStartTime;
        state.lastLapTime = lapDuration;
        if (state.bestLapTime === 0 || lapDuration < state.bestLapTime) {
          state.bestLapTime = lapDuration;
        }
        state.completedLaps += 1;
        state.lapStartTime = raceTime;
        state.checkpointsPassed = 0;

        if (isRaceMode && state.completedLaps >= this.totalLaps) {
          state.finished = true;
          state.finishTime = raceTime;
          return { type: 'RACE_FINISH', lap: state.completedLaps, lapTime: lapDuration };
        }

        state.lap = state.completedLaps + 1;
        return { type: 'LAP_COMPLETE', lap: state.completedLaps, lapTime: lapDuration };
      }
    }
    return null;
  }
}

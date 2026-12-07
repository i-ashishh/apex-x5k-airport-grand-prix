export class RaceProgress {
  constructor(trackNav) {
    this.trackNav = trackNav;
  }

  updateStandings(vehicles) {
    const totalLen = this.trackNav.totalLength;

    for (const v of vehicles) {
      if (v.finished) {
        // Finished cars rank ahead of unfinished cars, ordered by finishTime
        v.totalProgress = 1e9 - v.finishTime;
      } else {
        // Before crossing start line on lap 1 (starting grid is at totalLen - 43..16),
        // treat s > totalLen * 0.85 with checkpointsPassed === 0 as negative pre-start offset
        let lapS = v.trackS;
        if (v.completedLaps === 0 && v.checkpointsPassed < 2 && lapS > totalLen * 0.8) {
          lapS = lapS - totalLen;
        }
        v.totalProgress = v.completedLaps * totalLen + lapS;
      }
    }

    const sorted = [...vehicles].sort((a, b) => b.totalProgress - a.totalProgress);
    sorted.forEach((v, idx) => {
      v.racePosition = idx + 1;
    });

    return sorted;
  }
}

import { AI_DIFFICULTIES, AI_PROFILES } from './AIProfiles.js';
import { RacingLine } from './RacingLine.js';
import { AINavigation } from './AINavigation.js';
import { OvertakingSystem } from './OvertakingSystem.js';

export class AIDriver {
  constructor(carNumber, difficultyKey = 'NORMAL') {
    this.carNumber = carNumber;
    this.profile = AI_PROFILES[carNumber] || AI_PROFILES[4];
    this.difficultyKey = difficultyKey;
    this.difficulty = AI_DIFFICULTIES[difficultyKey] || AI_DIFFICULTIES.NORMAL;
    this.racingLine = new RacingLine();
    this.navigation = new AINavigation();
    this.overtaking = new OvertakingSystem();
    this.reactionTimer = 0;
  }

  setDifficulty(difficultyKey) {
    this.difficultyKey = difficultyKey;
    this.difficulty = AI_DIFFICULTIES[difficultyKey] || AI_DIFFICULTIES.NORMAL;
  }

  reset() {
    this.reactionTimer = 0;
  }

  update(state, allVehicles, trackNav, dt, raceActive, raceTime = 0) {
    if (!raceActive) {
      state.throttle = 0.42 + 0.18 * Math.sin(raceTime * 7 + this.carNumber);
      state.brake = 1.0;
      state.steerInput = 0;
      state.overboostActive = false;
      return;
    }

    if (this.reactionTimer < this.difficulty.launchReaction) {
      this.reactionTimer += dt;
      state.throttle = 0.65;
      state.brake = 0;
      state.steerInput = 0;
      return;
    }

    const idealLateral = this.racingLine.getIdealLateralOffset(trackNav, state.trackS + 44, this.profile);
    const { desiredOffset, speedCaution } = this.overtaking.computeTacticalOffset(
      state,
      allVehicles,
      trackNav,
      idealLateral,
      this.profile,
      this.difficulty
    );

    const guidance = this.navigation.computeGuidance(
      state,
      trackNav,
      desiredOffset,
      this.profile,
      this.difficulty
    );

    state.steerInput = guidance.steerInput;
    state.throttle = guidance.throttle * speedCaution;
    state.brake = guidance.brake;
    state.handbrake = false;

    // In HARD, EXTREME, and BEYOND POTENTIAL, AI deploys overboost aggressively on straights & exits
    const isBeyond = this.difficultyKey === 'BEYOND';
    state.overboostActive =
      (state.powerMode === 'UNLEASHED') ||
      (isBeyond && state.throttle > 0.72 && Math.abs(state.steerInput) < 0.22) ||
      (state.throttle > 0.88 && Math.abs(state.steerInput) < 0.14 && this.difficulty.overtakeAggression >= 0.72);
  }
}

export class OvertakingSystem {
  computeTacticalOffset(state, allVehicles, trackNav, idealLateral, profile, difficulty) {
    const totalLen = trackNav.totalLength;
    let desiredOffset = idealLateral;
    let speedCaution = 1.0;

    for (const other of allVehicles) {
      if (other.number === state.number) continue;

      let ds = other.trackS - state.trackS;
      if (ds < -totalLen * 0.5) ds += totalLen;
      if (ds > totalLen * 0.5) ds -= totalLen;

      const dLat = other.lateralOffset - state.lateralOffset;

      // Car ahead within 45m: either draft (TITAN) or pull out to overtake
      if (ds > 2.5 && ds < 45) {
        const lateralGap = Math.abs(other.lateralOffset - desiredOffset);
        if (ds > 16 && profile.slipstreamSeek > 0.7 && state.forwardSpeed > 45) {
          // Tuck into slipstream first
          desiredOffset = other.lateralOffset;
        } else if (lateralGap < 4.5) {
          // Pick wider side with more room to pass
          const proj = trackNav.getPointAtDistance(state.trackS + 30);
          const roomRight = proj.halfWidth - 2.8 - other.lateralOffset;
          const roomLeft = proj.halfWidth - 2.8 + other.lateralOffset;
          const passDir = roomRight >= roomLeft ? 1 : -1;
          const passMargin = 4.6 * difficulty.overtakeAggression + 1.4;
          desiredOffset = other.lateralOffset + passDir * passMargin;

          // If very close and blocked, lift slightly to avoid rear-ending
          if (ds < 9.5 && Math.abs(dLat) < 2.6 && state.forwardSpeed > other.forwardSpeed + 4) {
            speedCaution = 0.72;
          }
        }
      }

      // Car behind within 14m trying to pass: defensive positioning
      if (ds < -2 && ds > -15 && profile.defendBias > 0.55) {
        if (Math.abs(dLat) < 5.5) {
          desiredOffset = state.lateralOffset * 0.8 + idealLateral * 0.2;
        }
      }
    }

    return { desiredOffset, speedCaution };
  }
}

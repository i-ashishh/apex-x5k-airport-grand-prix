export class RacingLine {
  getIdealLateralOffset(trackNav, s, profile) {
    const pt = trackNav.getPointAtDistance(s);
    const ahead = trackNav.getPointAtDistance(s + 55);
    const k = Math.abs(pt.curvature) > Math.abs(ahead.curvature) ? pt.curvature : ahead.curvature;

    if (Math.abs(k) < 0.0014) {
      return 0;
    }

    // Positive curvature turns right (+normal), so apex is on the inside (+halfWidth)
    const sign = k > 0 ? 1 : -1;
    const maxOffset = (pt.halfWidth - 3.2) * (profile.apexBias || 0.8);
    const strength = Math.min(1, Math.abs(k) / 0.008);
    return sign * maxOffset * strength;
  }
}

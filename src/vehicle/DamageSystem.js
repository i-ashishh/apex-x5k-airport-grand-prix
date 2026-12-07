export class DamageSystem {
  constructor() {
    this.enabled = true;
    this.severityMultiplier = 1.0;
  }

  setMode(enabled, severityMultiplier = 1.0) {
    this.enabled = enabled;
    this.severityMultiplier = severityMultiplier;
  }

  applyImpact(state, impactSpeedMs) {
    if (!this.enabled || impactSpeedMs < 6) return 0;

    const rawDamage = Math.min(0.35, ((impactSpeedMs - 6) / 65) * 0.25 * this.severityMultiplier);
    state.damage = Math.min(1.0, state.damage + rawDamage);
    state.aeroDamage = Math.min(1.0, state.aeroDamage + rawDamage * 1.15);
    state.suspensionDamage = Math.min(1.0, state.suspensionDamage + rawDamage * 0.85);
    state.engineCondition = Math.max(0.45, state.engineCondition - rawDamage * 0.4);
    return rawDamage;
  }

  repair(state) {
    state.damage = 0;
    state.aeroDamage = 0;
    state.suspensionDamage = 0;
    state.engineCondition = 1.0;
  }
}

export const AI_DIFFICULTIES = {
  EASY: {
    id: 'EASY',
    label: 'EASY',
    cornerSpeedScale: 0.78,
    throttleCap: 0.88,
    brakeMargin: 1.28,
    overtakeAggression: 0.45,
    launchReaction: 0.30
  },
  NORMAL: {
    id: 'NORMAL',
    label: 'NORMAL',
    cornerSpeedScale: 0.90,
    throttleCap: 0.96,
    brakeMargin: 1.12,
    overtakeAggression: 0.72,
    launchReaction: 0.16
  },
  HARD: {
    id: 'HARD',
    label: 'HARD',
    cornerSpeedScale: 0.98,
    throttleCap: 1.0,
    brakeMargin: 1.02,
    overtakeAggression: 0.90,
    launchReaction: 0.08
  },
  EXTREME: {
    id: 'EXTREME',
    label: 'EXTREME',
    cornerSpeedScale: 1.04,
    throttleCap: 1.0,
    brakeMargin: 0.94,
    overtakeAggression: 1.0,
    launchReaction: 0.03
  },
  BEYOND: {
    id: 'BEYOND',
    label: 'BEYOND POTENTIAL',
    cornerSpeedScale: 1.12,
    throttleCap: 1.0,
    brakeMargin: 0.88,
    overtakeAggression: 1.15,
    launchReaction: 0.01
  }
};

export const AI_PROFILES = {
  1: {
    carNumber: 1,
    name: 'VORTEX',
    style: 'Aggressive',
    cornerRiskFactor: 1.06,
    brakeLateFactor: 0.92,
    overtakeThreshold: 0.82,
    defendBias: 0.45,
    apexBias: 0.80,
    slipstreamSeek: 0.55
  },
  2: {
    carNumber: 2,
    name: 'PHANTOM',
    style: 'Smooth & Calculated',
    cornerRiskFactor: 1.01,
    brakeLateFactor: 0.99,
    overtakeThreshold: 0.55,
    defendBias: 0.88,
    apexBias: 0.96,
    slipstreamSeek: 0.45
  },
  4: {
    carNumber: 4,
    name: 'TITAN',
    style: 'Adaptive Competitor',
    cornerRiskFactor: 1.04,
    brakeLateFactor: 0.95,
    overtakeThreshold: 0.75,
    defendBias: 0.70,
    apexBias: 0.88,
    slipstreamSeek: 1.0
  }
};

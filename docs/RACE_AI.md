# AI Racing Architecture

All three AI drivers run through the exact same `VehicleDynamics` physics pipeline as the player—no teleportation and no secret speed/grip multipliers.

- **Personalities**:
  - `CAR 01 VORTEX`: Aggressive braking & cornering risk, early overtaking.
  - `CAR 02 PHANTOM`: Smooth apex precision, consistent braking, strong defensive positioning.
  - `CAR 04 TITAN`: Adaptive competitor that seeks slipstream drafting on straights before pulling out to pass.
- **Difficulties (`EASY`, `NORMAL`, `HARD`, `EXTREME`)**: Scale decision quality (corner speed utilization, braking margin, overtake aggression, and launch reaction time).

# Test Report — APEX FORGE // X5K AIRPORT GRAND PRIX

## Automated Unit Tests (`npm test` / `node --test tests/*.test.mjs`)
- **Result**: 5 / 5 passed, 0 failed (duration: 262.3 ms).
- **Verified Cases**:
  1. `TrackNavigation`: Closed-loop ~6,000 m circuit (`5,500–7,500 m` verified), 6 sectors, 12 checkpoints, closed-loop continuity (`< 2.0 m` seam), and `projectPoint()` lateral/sector accuracy.
  2. `RaceGrid`: Staggered 4-car starting grid assigning `P1: Car 01`, `P2: Car 02`, `P3: Car 03 (Player)`, `P4: Car 04`.
  3. `VehicleDynamics`: Fixed `1/120 s` timestep stability across 1,200 steps (10 s) in `STANDARD` (`5,000 HP`) and `UNLEASHED` (`10,000 HP`), confirming `> 380 km/h` in 10 s `STANDARD`, higher velocity in `UNLEASHED`, and zero `NaN` / `Infinity` values.
  4. `AIDriver`: `CAR 01 VORTEX` (`HARD` difficulty) steering and braking smoothly into Sector 2 Heavy Braking Zone from `486 km/h` using identical `VehicleDynamics`.
  5. `RaceProgress`: Accurate P1–P4 standings from `completedLaps` + checkpoint-validated spline progress.

## Static & Sandbox Web App Validation (`check_web_app.py`)
- **Result**: `OK: no issues found.` on `apex-x5k-airport-grand-prix.html` (189,846 bytes).

## Known Limitations
- Because the sandbox VM has no outbound internet access, live CDN Three.js (`r128`) rendering and `npm install` / `vite build` require an internet-connected environment (such as the user's browser or GitHub Actions).
- Local `node_modules` and `dist/` are intentionally omitted from the `.zip` package; run `npm install && npm run dev` or `npm run build` locally.

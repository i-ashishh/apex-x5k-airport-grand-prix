# Vehicle Physics & Assumptions

- **Fixed Timestep**: `120 Hz` (`dt = 1/120 s`, max 8 substeps per render frame) in `SimulationClock.js`.
- **Mass & Dimensions**: `798 kg` total mass, `3.55 m` wheelbase, `0.36 m` wheel radius.
- **Speed-Sensitive Steering**: Max steering angle tapers smoothly from `0.42 rad` at low speed down to `0.055 rad` at extreme runway speeds (500+ km/h) to prevent snap-spin.
- **Tyre Model**: Pacejka-inspired lateral slip curve (`peakMu = 1.92` slick compound), thermal window (`85–105 °C`), load sensitivity, and optional Endurance wear.
- **Aerodynamics**: Quadratic drag (`Cd = 0.72`, `A = 1.48 m²`) + Front/Rear/Venturi Underfloor downforce + automatic DRS low-drag flap + Brake-Airbrake deployment + 26% slipstream drag reduction within 38m behind a competitor.
- **Containment**: Track safety barriers clamp lateral excursions (`halfWidth + 10.5m`) and scrub wall-normal velocity to prevent tunnelling.

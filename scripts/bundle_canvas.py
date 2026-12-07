import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_HTML = os.path.abspath(os.path.join(ROOT, '..', '..', 'output', 'apex-x5k-airport-grand-prix.html'))

# Exact topological dependency order
MODULE_ORDER = [
    'src/core/EventManager.js',
    'src/core/SimulationClock.js',
    'src/racing/TrackNavigation.js',
    'src/vehicle/VehicleState.js',
    'src/vehicle/Powertrain.js',
    'src/vehicle/Transmission.js',
    'src/vehicle/Aerodynamics.js',
    'src/vehicle/Suspension.js',
    'src/vehicle/TyreModel.js',
    'src/vehicle/DamageSystem.js',
    'src/vehicle/VehicleDynamics.js',
    'src/vehicle/FormulaCarBuilder.js',
    'src/vehicle/VehicleAnimation.js',
    'src/racing/RaceGrid.js',
    'src/racing/CheckpointManager.js',
    'src/racing/LapManager.js',
    'src/racing/RaceProgress.js',
    'src/racing/CollisionSystem.js',
    'src/ai/AIProfiles.js',
    'src/ai/RacingLine.js',
    'src/ai/AINavigation.js',
    'src/ai/OvertakingSystem.js',
    'src/ai/AIDriver.js',
    'src/environment/Lighting.js',
    'src/environment/Runway.js',
    'src/environment/Taxiways.js',
    'src/environment/RaceCircuit.js',
    'src/environment/AirportBuildings.js',
    'src/environment/TracksideProps.js',
    'src/environment/AirportWorld.js',
    'src/effects/Smoke.js',
    'src/effects/Sparks.js',
    'src/effects/SpeedEffects.js',
    'src/audio/EngineAudio.js',
    'src/audio/TurboAudio.js',
    'src/audio/TyreAudio.js',
    'src/audio/EnvironmentAudio.js',
    'src/audio/AudioManager.js',
    'src/camera/ChaseCamera.js',
    'src/camera/CockpitCamera.js',
    'src/camera/CinematicCamera.js',
    'src/camera/ReplayCamera.js',
    'src/racing/RaceController.js',
    'src/core/RaceManager.js',
    'src/ui/Controls.js',
    'src/ui/Minimap.js',
    'src/ui/RaceHUD.js',
    'src/ui/StartGrid.js',
    'src/ui/ResultsScreen.js',
    'src/ui/Settings.js',
    'src/core/Game.js',
    'src/main.js',
]

def strip_module_syntax(src):
    lines = []
    for line in src.splitlines():
        if re.match(r'^\s*import\s+.*from\s+[\'"].*[\'"];?\s*$', line):
            continue
        line = re.sub(r'^(\s*)export\s+(class|const|let|function)\s+', r'\1\2 ', line)
        lines.append(line)
    return '\n'.join(lines)

def main():
    with open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8') as f:
        html = f.read()

    bundled_parts = ['window.addEventListener("load", function() {']
    for rel in MODULE_ORDER:
        path = os.path.join(ROOT, rel)
        with open(path, 'r', encoding='utf-8') as f:
            code = strip_module_syntax(f.read())
        # Replace DOMContentLoaded inside main.js since we are already inside window load
        if rel == 'src/main.js':
            code = code.replace("window.addEventListener('DOMContentLoaded', () => {", "(function() {")
            code = code.replace("});", "})();")
        bundled_parts.append(f'// === {rel} ===\n{code}')
    bundled_parts.append('});')

    bundle_js = '\n\n'.join(bundled_parts)
    cdn_and_bundle = (
        '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
        '<script>\n'
        + bundle_js +
        '\n</script>'
    )

    out_html = html.replace('<script type="module" src="/src/main.js"></script>', cdn_and_bundle)
    os.makedirs(os.path.dirname(OUT_HTML), exist_ok=True)
    with open(OUT_HTML, 'w', encoding='utf-8') as f:
        f.write(out_html)
    print(f'Bundled Canvas HTML written to {OUT_HTML} ({len(out_html)} bytes)')

if __name__ == '__main__':
    main()

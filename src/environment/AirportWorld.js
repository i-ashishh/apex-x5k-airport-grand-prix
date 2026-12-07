import { Lighting } from './Lighting.js';
import { Runway } from './Runway.js';
import { Taxiways } from './Taxiways.js';
import { RaceCircuit } from './RaceCircuit.js';
import { AirportBuildings } from './AirportBuildings.js';
import { TracksideProps } from './TracksideProps.js';

export class AirportWorld {
  constructor(scene, renderer, trackNav) {
    this.scene = scene;
    this.renderer = renderer;
    this.trackNav = trackNav;

    this.lighting = new Lighting(scene, renderer);
    this.runway = new Runway();
    this.taxiways = new Taxiways();
    this.raceCircuit = new RaceCircuit();
    this.buildings = new AirportBuildings();
    this.props = new TracksideProps();
  }

  build() {
    this.raceCircuit.build(this.scene, this.trackNav);
    this.runway.build(this.scene);
    this.taxiways.build(this.scene, this.trackNav);
    this.buildings.build(this.scene);
    this.props.build(this.scene, this.trackNav);
  }

  setStartLights(litCount, green = false) {
    this.raceCircuit.setStartLights(litCount, green);
  }

  applyQualityPreset(preset) {
    this.lighting.applyQualityPreset(preset);
  }

  update(playerState) {
    if (playerState) {
      this.lighting.update(playerState.x, playerState.z);
    }
  }
}

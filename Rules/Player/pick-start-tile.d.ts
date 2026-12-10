import { EarthStartTileRegistry } from '@civ-clone/civ1-earth-generator/EarthStartTileRegistry';
import { Engine } from '@civ-clone/core-engine/Engine';
import { GoodyHutRegistry } from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import PickStartTile from '@civ-clone/core-world-generator/Rules/PickStartTile';
import LandMass from '@civ-clone/core-world/LandMass';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
export declare const minimumBuildableTiles = 32;
export type SiteOptions = {
  width: number;
  height: number;
  landMasses: LandMass[];
  away: Tile[];
  goodyHutRegistry: GoodyHutRegistry;
  terrainFeatureRegistry: TerrainFeatureRegistry;
  randomNumberGenerator: () => number;
  room?: number;
  excludes?: (tile: Tile, landMass: LandMass) => boolean;
  ruleRegistry?: RuleRegistry;
};
/**
 * Where a civilization is put, as v474.05 looks for it (civd `NEWGAME.C` ~238, `init_civ`, the one loop for a start and
 * for a civilization coming back): a square of land with no hut, worth at least 12 as a city site (`lib/siteValue`), at
 * least 10 from every square of `away`, on a continent with `room` Grassland, Plains or River squares, and away from
 * the map's edges, and that every `StartTileAllowed` rule (core-world-generator) allows: an add-on's rules keep a
 * player off a square it puts something on. Its 2,000 random tries relax the site by 1 every 32, and the distance and
 * the room by 1 every 64.
 * Here each step is tried in turn, choosing at random among the squares that pass (civ-clone/web-renderer#289).
 * `undefined` when no square passes even the last step.
 */
export declare const pickSite: ({
  width,
  height,
  landMasses,
  away,
  goodyHutRegistry,
  terrainFeatureRegistry,
  randomNumberGenerator,
  room: roomAsked,
  excludes,
  ruleRegistry,
}: SiteOptions) => Tile | undefined;
/**
 * Where the next civilization starts (`pickSite`): at least 10 from every start square already used, on a continent
 * with 32 Grassland, Plains or River squares. `undefined` when no square passes even the last step: no land away from
 * the edges, with no hut and no start on it, on a continent with any Grassland, Plains or River.
 */
export declare const pickStartTile: (
  world: World,
  usedStartSquares: Tile[],
  goodyHutRegistry: GoodyHutRegistry,
  terrainFeatureRegistry: TerrainFeatureRegistry,
  randomNumberGenerator: () => number,
  ruleRegistry?: RuleRegistry
) => Tile | undefined;
export declare const getRules: (
  earthStartTileRegistry?: EarthStartTileRegistry,
  engine?: Engine,
  randomNumberGenerator?: () => number,
  goodyHutRegistry?: GoodyHutRegistry,
  terrainFeatureRegistry?: TerrainFeatureRegistry,
  ruleRegistry?: RuleRegistry
) => PickStartTile[];
export default getRules;

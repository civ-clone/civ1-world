import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Built from '@civ-clone/core-world/Rules/Built';
export declare const PATTERNED_FEATURES =
  'civ1-world:world/built/patterned-features';
/**
 * Once the world is made, every square is given the features its position gives its terrain in v474.05: special
 * resources by the world's seed, drawn here, and Grassland's and River's Shields by their own pattern (`lib/patterned`,
 * civ-clone/web-renderer#1307). A feature the terrain already has, from a generator say, isn't given twice. Superseded
 * by civ1-enhanced's "special resources at random", under which each terrain rolls for its own when it is made.
 *
 * It runs ahead of every other `Built` rule, so that what they read of a square, civ1-player's ranking of start squares
 *  say, already has its features, and it clears each square's cached yields once it has given it any.
 */
export declare const getRules: (
  terrainFeatureRegistry?: TerrainFeatureRegistry,
  randomNumberGenerator?: () => number
) => Built[];
export default getRules;

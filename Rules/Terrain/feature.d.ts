import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Feature from '@civ-clone/core-terrain-feature/Rules/Feature';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
export declare const SHIELD_CHANCE = 0.5;
export declare const SPECIAL_CHANCE = 0.2;
/**
 * Each random roll's id: a special or Shield, at its odds, for one terrain. v474.05 places none of these at random
 * (`lib/patterned`, civ-clone/web-renderer#1307), so civ1-world doesn't register them: civ1-enhanced's "special
 * resources at random" set does, in place of the patterned rules.
 */
export declare const FEATURE_RULES: {
  [id: string]: [typeof TerrainFeature, number, typeof Terrain];
};
/**
 * The random rolls, as `core-terrain-feature`'s `feature()` makes them (the feature asked for, the terrain, then the
 * roll, so nothing is drawn for a terrain the rule isn't for), each with its id from `FEATURE_RULES`.
 */
export declare const getRules: (
  terrainFeatureRegistry?: TerrainFeatureRegistry,
  randomNumberGenerator?: () => number
) => Feature[];
export default getRules;

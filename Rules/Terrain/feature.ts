import {
  Arctic,
  Desert,
  Forest,
  Grassland,
  Hills,
  Jungle,
  Mountains,
  Ocean,
  Plains,
  River,
  Swamp,
  Tundra,
} from '../../Terrains';
import {
  Coal,
  Fish,
  Game,
  Gems,
  Gold,
  Horse,
  Oasis,
  Oil,
  Seal,
  Shield,
} from '../../TerrainFeatures';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Feature from '@civ-clone/core-terrain-feature/Rules/Feature';
import { instance as rngInstance } from '@civ-clone/core-random';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';

// How often a Grassland (or River) square has a Shield. The Grassland a Jungle or a Swamp is cleared to rolls at the
//  same odds (`Rules/Tile/terrain-changed`).
export const SHIELD_CHANCE = 0.5;

// How often any other terrain has its special resource.
export const SPECIAL_CHANCE = 0.2;

/**
 * Each random roll's id: a special or Shield, at its odds, for one terrain. v474.05 places none of these at random
 * (`lib/patterned`, civ-clone/web-renderer#1307), so civ1-world doesn't register them: civ1-enhanced's "special
 * resources at random" set does, in place of the patterned rules.
 */
export const FEATURE_RULES: {
  [id: string]: [typeof TerrainFeature, number, typeof Terrain];
} = {
  'civ1-world:terrain/feature/coal-on-hills': [Coal, SPECIAL_CHANCE, Hills],
  'civ1-world:terrain/feature/fish-in-ocean': [Fish, SPECIAL_CHANCE, Ocean],
  'civ1-world:terrain/feature/game-in-forest': [Game, SPECIAL_CHANCE, Forest],
  'civ1-world:terrain/feature/game-on-tundra': [Game, SPECIAL_CHANCE, Tundra],
  'civ1-world:terrain/feature/gems-in-jungle': [Gems, SPECIAL_CHANCE, Jungle],
  'civ1-world:terrain/feature/gold-in-mountains': [
    Gold,
    SPECIAL_CHANCE,
    Mountains,
  ],
  'civ1-world:terrain/feature/horses-on-plains': [
    Horse,
    SPECIAL_CHANCE,
    Plains,
  ],
  'civ1-world:terrain/feature/oasis-in-desert': [Oasis, SPECIAL_CHANCE, Desert],
  'civ1-world:terrain/feature/oil-in-swamp': [Oil, SPECIAL_CHANCE, Swamp],
  'civ1-world:terrain/feature/seals-on-arctic': [Seal, SPECIAL_CHANCE, Arctic],
  'civ1-world:terrain/feature/shield-on-grassland': [
    Shield,
    SHIELD_CHANCE,
    Grassland,
  ],
  'civ1-world:terrain/feature/shield-on-river': [Shield, SHIELD_CHANCE, River],
};

/**
 * The random rolls, as `core-terrain-feature`'s `feature()` makes them (the feature asked for, the terrain, then the
 * roll, so nothing is drawn for a terrain the rule isn't for), each with its id from `FEATURE_RULES`.
 */
export const getRules: (
  terrainFeatureRegistry?: TerrainFeatureRegistry,
  randomNumberGenerator?: () => number
) => Feature[] = (
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance,
  randomNumberGenerator: () => number = rngInstance
): Feature[] =>
  Object.entries(FEATURE_RULES).map(
    ([id, [FeatureType, chance, TerrainType]]: [
      string,
      [typeof TerrainFeature, number, typeof Terrain]
    ]): Feature =>
      new Feature(
        id,
        new Criterion(
          (TerrainFeatureType: typeof TerrainFeature): boolean =>
            TerrainFeatureType === FeatureType
        ),
        new Criterion(
          (
            TerrainFeatureType: typeof TerrainFeature,
            terrain: Terrain
          ): boolean => terrain instanceof TerrainType
        ),
        new Criterion((): boolean => randomNumberGenerator() <= chance),
        new Effect(
          (TerrainFeatureType: typeof TerrainFeature, terrain: Terrain): void =>
            terrainFeatureRegistry.register(new TerrainFeatureType(terrain))
        )
      )
  );

export default getRules;

import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import High from '@civ-clone/core-rule/Priorities/High';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import patternedFeatures from '../../lib/patterned';
import { instance as rngInstance } from '@civ-clone/core-random';

export const PATTERNED_FEATURES = 'civ1-world:world/built/patterned-features';

/**
 * Once the world is made, every square is given the features its position gives its terrain in v474.05: special
 * resources by the world's seed, drawn here, and Grassland's and River's Shields by their own pattern (`lib/patterned`,
 * civ-clone/web-renderer#1307). A feature the terrain already has, from a generator say, isn't given twice. Superseded
 * by civ1-enhanced's "special resources at random", under which each terrain rolls for its own when it is made.
 *
 * A `Shaped` rule (core-world), keeping the id it had as a `Built` rule, so it runs before every `Built` rule: what they
 *  read of a square, civ1-player's ranking of start squares say, already has its features. `High`, so it runs ahead of
 *  an add-on's own `Shaped` rules too: one that puts something on a square (a natural wonder) can take off what this
 *  gave it, and nothing is laid on it afterwards. It clears each square's cached yields once it has given it any.
 */
export const getRules = (
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance,
  randomNumberGenerator: () => number = rngInstance
): Shaped[] => [
  new Shaped(
    PATTERNED_FEATURES,
    new High(),
    new Effect((world: World): void => {
      const seed = world.seed(randomNumberGenerator),
        height = world.height();

      world.entries().forEach((tile: Tile): void => {
        const terrain = tile.terrain(),
          existing = terrainFeatureRegistry.getByTerrain(terrain),
          features = patternedFeatures(
            terrain,
            tile.x(),
            tile.y(),
            height,
            seed
          ).filter(
            (feature: TerrainFeature): boolean =>
              !existing.some(
                (other: TerrainFeature): boolean =>
                  other.constructor === feature.constructor
              )
          );

        if (features.length > 0) {
          terrainFeatureRegistry.register(...features);
          tile.clearYieldCache(null);
        }
      });
    })
  ),
];

export default getRules;

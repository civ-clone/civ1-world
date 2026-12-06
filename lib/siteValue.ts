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
} from '../Terrains';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import { Shield } from '../TerrainFeatures';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import Tile from '@civ-clone/core-world/Tile';
import civ1Distance from './civ1Distance';

/**
 * What one square is worth to a city working it, by its terrain, then with its special (civd `WORLDGEN.C` ~441
 * `score_sites`'s `weights`): food × 3 + trade, + shields × 2 except on Grassland and River, + a Mine's bonus, or else
 * twice an Irrigation's (`GAME.C` `terrains` and `work_rules`). River's Mine "bonus" of none wins over its
 * Irrigation's, as `work_rules` has it.
 */
export const squareWeights: [typeof Terrain, number, number][] = [
  [Desert, 3, 12],
  [Plains, 7, 11],
  [Grassland, 8, 8],
  [Forest, 7, 13],
  [Hills, 6, 10],
  [Mountains, 3, 9],
  [Tundra, 3, 9],
  [Arctic, 0, 6],
  [Swamp, 3, 11],
  [Jungle, 3, 7],
  [Ocean, 5, 11],
  [River, 7, 7],
];

const isStartTerrain = (terrain: Terrain): boolean =>
  terrain instanceof Grassland ||
  terrain instanceof Plains ||
  terrain instanceof River;

const featuresOf = (
  tile: Tile,
  terrainFeatureRegistry: TerrainFeatureRegistry
): TerrainFeature[] => terrainFeatureRegistry.getByTerrain(tile.terrain());

const hasShield = (
  tile: Tile,
  terrainFeatureRegistry: TerrainFeatureRegistry
): boolean =>
  featuresOf(tile, terrainFeatureRegistry).some(
    (feature: TerrainFeature): boolean => feature instanceof Shield
  );

const squareWeight = (
  tile: Tile,
  terrainFeatureRegistry: TerrainFeatureRegistry
): number => {
  const terrain = tile.terrain(),
    weights = squareWeights.find(
      ([TerrainType]) => terrain instanceof TerrainType
    );

  if (!weights) {
    return 0;
  }

  const [, plain, special] = weights,
    features = featuresOf(tile, terrainFeatureRegistry),
    hasSpecial = features.some(
      (feature: TerrainFeature): boolean => !(feature instanceof Shield)
    );

  // Grassland and River with a shield score 2 more.
  return (
    (hasSpecial ? special : plain) +
    ((terrain instanceof Grassland || terrain instanceof River) &&
    hasShield(tile, terrainFeatureRegistry)
      ? 2
      : 0)
  );
};

/**
 * What v474.05 thinks of a square as a city site (civd `WORLDGEN.C` ~438 `score_sites`), from 8 to 15 on Grassland,
 * Plains or River, and 0 anywhere else or on the two rows nearest either pole. The 21 squares a city there would work
 * are scored (`squareWeights`), the 9 nearest twice over and the square itself four times; a Grassland or River
 * centre with no shield loses 16; and the total is scaled to `clamp((total − 120) / 8, 1, 15) / 2 + 8`.
 *
 * It's what a civilization needs to start on a square (civ-clone/web-renderer#289), and what a hut's tribe needs to
 * settle as a city (above 12).
 */
export const siteValue = (
  tile: Tile,
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance
): number => {
  const height = tile.map().height();

  if (
    tile.y() < 2 ||
    tile.y() >= height - 2 ||
    !isStartTerrain(tile.terrain())
  ) {
    return 0;
  }

  const total = tile
    .getSurroundingArea(2)
    .entries()
    .filter((square: Tile): boolean => civ1Distance(tile, square) <= 2)
    .reduce((total: number, square: Tile): number => {
      const weight = squareWeight(square, terrainFeatureRegistry);

      if (square === tile) {
        return total + weight * 4;
      }

      return total + (tile.isNeighbourOf(square) ? weight * 2 : weight);
    }, 0);

  const centrePenalty =
    !(tile.terrain() instanceof Plains) &&
    !hasShield(tile, terrainFeatureRegistry)
      ? 16
      : 0;

  return (
    Math.floor(
      Math.min(Math.max(Math.trunc((total - centrePenalty - 120) / 8), 1), 15) /
        2
    ) + 8
  );
};

export default siteValue;

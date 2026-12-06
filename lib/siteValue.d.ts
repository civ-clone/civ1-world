import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
/**
 * What one square is worth to a city working it, by its terrain, then with its special (civd `WORLDGEN.C` ~441
 * `score_sites`'s `weights`): food × 3 + trade, + shields × 2 except on Grassland and River, + a Mine's bonus, or else
 * twice an Irrigation's (`GAME.C` `terrains` and `work_rules`). River's Mine "bonus" of none wins over its
 * Irrigation's, as `work_rules` has it.
 */
export declare const squareWeights: [typeof Terrain, number, number][];
/**
 * What v474.05 thinks of a square as a city site (civd `WORLDGEN.C` ~438 `score_sites`), from 8 to 15 on Grassland,
 * Plains or River, and 0 anywhere else or on the two rows nearest either pole. The 21 squares a city there would work
 * are scored (`squareWeights`), the 9 nearest twice over and the square itself four times; a Grassland or River
 * centre with no shield loses 16; and the total is scaled to `clamp((total − 120) / 8, 1, 15) / 2 + 8`.
 *
 * It's what a civilization needs to start on a square (civ-clone/web-renderer#289), and what a hut's tribe needs to
 * settle as a city (above 12).
 */
export declare const siteValue: (
  tile: Tile,
  terrainFeatureRegistry?: TerrainFeatureRegistry
) => number;
export default siteValue;

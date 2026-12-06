import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
/**
 * Whether a square holds a special resource in v474.05 (civd `MAP.C` ~575, `patterned_cell`), whatever its terrain:
 * one square in each four-by-four block, at a place in it the world's seed (`map_rng_state`, `World.seed()`) shifts
 * from block to block, and none on the two rows nearest each pole (v474.05's `y <= 1 || y >= 48` on its 50 rows).
 */
export declare const patternedSpecial: (
  x: number,
  y: number,
  height: number,
  seed: number
) => boolean;
/**
 * Whether a Grassland or River square has its Shield in v474.05 (civd `CITYMGT.C` ~1975, `tile_yield`): it is taken
 * away where `(x * 7 + y * 11) & 2` is set, so it stays on about half the squares, the same ones in every game.
 */
export declare const patternedShield: (x: number, y: number) => boolean;
/**
 * The special each terrain has where `patternedSpecial` holds (civd `GAME.C` ~47-58, the second half of `terrains`).
 * Grassland's and River's special records are the same as the terrains themselves, so they have none to show; one
 * shows when the square's terrain changes to one of these.
 */
export declare const specials: [typeof Terrain, typeof TerrainFeature][];
/**
 * The features `terrain` has at (`x`, `y`) in v474.05, on a world `height` rows high with seed `seed`: its special,
 * if the square has one and the terrain shows it, and a Grassland's or River's Shield, if the square keeps it.
 */
export declare const patternedFeatures: (
  terrain: Terrain,
  x: number,
  y: number,
  height: number,
  seed: number
) => TerrainFeature[];
export default patternedFeatures;

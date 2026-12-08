import Terrain from '@civ-clone/core-terrain/Terrain';
/** The highest the level goes. */
export declare const MAXIMUM_LEVEL = 99;
/** The level at which, with more than `WARNING_SQUARES` squares polluted, scientists warn. */
export declare const WARNING_LEVEL = 12;
export declare const WARNING_SQUARES = 6;
/** The level above which the world warms. */
export declare const WARMING_LEVEL = 16;
/** The sun in the status window: none at level 0, then one of four stages. */
export declare const sunStage: (level: number) => number | null;
/** v474.05's hash of a square, which picks the squares that dry out in each warming. */
export declare const droughtHash: (x: number, y: number) => number;
export interface Warmed {
  terrain: typeof Terrain | null;
  flooded: boolean;
  touched: boolean;
}
/**
 * What the warming numbered `warmings` (0 for the first) does to a square of `terrain` at (`x`, `y`) with
 *  `oceanNeighbours` of its `neighbours` squares Ocean. Only Desert, Plains, Grassland and Forest change. The coast
 *  comes first: with 7 less `warmings` of 8 neighbours Ocean it floods, to Swamp, or Jungle for a Forest. Otherwise a
 *  square whose hash is `warmings` dries out. On a grid with other than 8 neighbours the same share of them is asked
 *  for.
 */
export declare const warmed: (
  terrain: Terrain,
  x: number,
  y: number,
  oceanNeighbours: number,
  warmings: number,
  neighbours?: number
) => Warmed;

import { Desert, Forest, Grassland, Jungle, Plains, Swamp } from '../Terrains';
import Terrain from '@civ-clone/core-terrain/Terrain';

// Global warming as v474.05 has it (civd `TURN.C:604-611`, `WORLDGEN.C:789-812`, civ-clone/web-renderer#365).

/** The highest the level goes. */
export const MAXIMUM_LEVEL = 99;
/** The level at which, with more than `WARNING_SQUARES` squares polluted, scientists warn. */
export const WARNING_LEVEL = 12;
export const WARNING_SQUARES = 6;
/** The level above which the world warms. */
export const WARMING_LEVEL = 16;

/** The sun in the status window: none at level 0, then one of four stages. */
export const sunStage = (level: number): number | null =>
  level <= 0 ? null : Math.min(Math.trunc(level / 4), 3);

/** v474.05's hash of a square, which picks the squares that dry out in each warming. */
export const droughtHash = (x: number, y: number): number =>
  (11 * x + 13 * y) & 7;

export interface Warmed {
  // What the square becomes: `null` when it stays as it is.
  terrain: typeof Terrain | null;
  // Whether its Irrigation and Mine go, as they do on a flooded coast and not in a drought.
  flooded: boolean;
  // Whether the square was picked at all: a hut on it goes, even where the terrain stays (a Desert in a drought).
  touched: boolean;
}

const untouched: Warmed = { terrain: null, flooded: false, touched: false },
  coastal = new Map<typeof Terrain, typeof Terrain>([
    [Desert, Swamp],
    [Plains, Swamp],
    [Grassland, Swamp],
    [Forest, Jungle],
  ]),
  drought = new Map<typeof Terrain, typeof Terrain | null>([
    [Desert, null],
    [Plains, Desert],
    [Grassland, Plains],
    [Forest, Plains],
  ]);

/**
 * What the warming numbered `warmings` (0 for the first) does to a square of `terrain` at (`x`, `y`) with
 *  `oceanNeighbours` of its `neighbours` squares Ocean. Only Desert, Plains, Grassland and Forest change. The coast
 *  comes first: with 7 less `warmings` of 8 neighbours Ocean it floods, to Swamp, or Jungle for a Forest. Otherwise a
 *  square whose hash is `warmings` dries out. On a grid with other than 8 neighbours the same share of them is asked
 *  for.
 */
export const warmed = (
  terrain: Terrain,
  x: number,
  y: number,
  oceanNeighbours: number,
  warmings: number,
  neighbours = 8
): Warmed => {
  const TerrainType = [...coastal.keys()].find(
    (Type): boolean => terrain instanceof Type
  );

  if (TerrainType === undefined) {
    return untouched;
  }

  if (oceanNeighbours * 8 >= (7 - warmings) * neighbours) {
    return { terrain: coastal.get(TerrainType)!, flooded: true, touched: true };
  }

  if (droughtHash(x, y) === warmings) {
    return {
      terrain: drought.get(TerrainType) ?? null,
      flooded: false,
      touched: true,
    };
  }

  return untouched;
};

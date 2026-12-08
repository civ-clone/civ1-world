"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.warmed = exports.droughtHash = exports.sunStage = exports.WARMING_LEVEL = exports.WARNING_SQUARES = exports.WARNING_LEVEL = exports.MAXIMUM_LEVEL = void 0;
const Terrains_1 = require("../Terrains");
// Global warming as v474.05 has it (civd `TURN.C:604-611`, `WORLDGEN.C:789-812`, civ-clone/web-renderer#365).
/** The highest the level goes. */
exports.MAXIMUM_LEVEL = 99;
/** The level at which, with more than `WARNING_SQUARES` squares polluted, scientists warn. */
exports.WARNING_LEVEL = 12;
exports.WARNING_SQUARES = 6;
/** The level above which the world warms. */
exports.WARMING_LEVEL = 16;
/** The sun in the status window: none at level 0, then one of four stages. */
const sunStage = (level) => level <= 0 ? null : Math.min(Math.trunc(level / 4), 3);
exports.sunStage = sunStage;
/** v474.05's hash of a square, which picks the squares that dry out in each warming. */
const droughtHash = (x, y) => (11 * x + 13 * y) & 7;
exports.droughtHash = droughtHash;
const untouched = { terrain: null, flooded: false, touched: false }, coastal = new Map([
    [Terrains_1.Desert, Terrains_1.Swamp],
    [Terrains_1.Plains, Terrains_1.Swamp],
    [Terrains_1.Grassland, Terrains_1.Swamp],
    [Terrains_1.Forest, Terrains_1.Jungle],
]), drought = new Map([
    [Terrains_1.Desert, null],
    [Terrains_1.Plains, Terrains_1.Desert],
    [Terrains_1.Grassland, Terrains_1.Plains],
    [Terrains_1.Forest, Terrains_1.Plains],
]);
/**
 * What the warming numbered `warmings` (0 for the first) does to a square of `terrain` at (`x`, `y`) with
 *  `oceanNeighbours` of its `neighbours` squares Ocean. Only Desert, Plains, Grassland and Forest change. The coast
 *  comes first: with 7 less `warmings` of 8 neighbours Ocean it floods, to Swamp, or Jungle for a Forest. Otherwise a
 *  square whose hash is `warmings` dries out. On a grid with other than 8 neighbours the same share of them is asked
 *  for.
 */
const warmed = (terrain, x, y, oceanNeighbours, warmings, neighbours = 8) => {
    var _a;
    const TerrainType = [...coastal.keys()].find((Type) => terrain instanceof Type);
    if (TerrainType === undefined) {
        return untouched;
    }
    if (oceanNeighbours * 8 >= (7 - warmings) * neighbours) {
        return { terrain: coastal.get(TerrainType), flooded: true, touched: true };
    }
    if ((0, exports.droughtHash)(x, y) === warmings) {
        return {
            terrain: (_a = drought.get(TerrainType)) !== null && _a !== void 0 ? _a : null,
            flooded: false,
            touched: true,
        };
    }
    return untouched;
};
exports.warmed = warmed;
//# sourceMappingURL=globalWarming.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.patternedFeatures = exports.specials = exports.patternedShield = exports.patternedSpecial = void 0;
const Terrains_1 = require("../Terrains");
const TerrainFeatures_1 = require("../TerrainFeatures");
/**
 * Whether a square holds a special resource in v474.05 (civd `MAP.C` ~575, `patterned_cell`), whatever its terrain:
 * one square in each four-by-four block, at a place in it the world's seed (`map_rng_state`, `World.seed()`) shifts
 * from block to block, and none on the two rows nearest each pole (v474.05's `y <= 1 || y >= 48` on its 50 rows).
 */
const patternedSpecial = (x, y, height, seed) => y > 1 &&
    y < height - 2 &&
    (x & 3) * 4 + (y & 3) === (((x >> 2) * 13 + (y >> 2) * 11 + seed) & 15);
exports.patternedSpecial = patternedSpecial;
/**
 * Whether a Grassland or River square has its Shield in v474.05 (civd `CITYMGT.C` ~1975, `tile_yield`): it is taken
 * away where `(x * 7 + y * 11) & 2` is set, so it stays on about half the squares, the same ones in every game.
 */
const patternedShield = (x, y) => ((x * 7 + y * 11) & 2) === 0;
exports.patternedShield = patternedShield;
/**
 * The special each terrain has where `patternedSpecial` holds (civd `GAME.C` ~47-58, the second half of `terrains`).
 * Grassland's and River's special records are the same as the terrains themselves, so they have none to show; one
 * shows when the square's terrain changes to one of these.
 */
exports.specials = [
    [Terrains_1.Desert, TerrainFeatures_1.Oasis],
    [Terrains_1.Plains, TerrainFeatures_1.Horse],
    [Terrains_1.Forest, TerrainFeatures_1.Game],
    [Terrains_1.Hills, TerrainFeatures_1.Coal],
    [Terrains_1.Mountains, TerrainFeatures_1.Gold],
    [Terrains_1.Tundra, TerrainFeatures_1.Game],
    [Terrains_1.Arctic, TerrainFeatures_1.Seal],
    [Terrains_1.Swamp, TerrainFeatures_1.Oil],
    [Terrains_1.Jungle, TerrainFeatures_1.Gems],
    [Terrains_1.Ocean, TerrainFeatures_1.Fish],
];
/**
 * The features `terrain` has at (`x`, `y`) in v474.05, on a world `height` rows high with seed `seed`: its special,
 * if the square has one and the terrain shows it, and a Grassland's or River's Shield, if the square keeps it.
 */
const patternedFeatures = (terrain, x, y, height, seed) => {
    var _a;
    const features = [], [, Special] = (_a = exports.specials.find(([TerrainType]) => terrain instanceof TerrainType)) !== null && _a !== void 0 ? _a : [];
    if (Special !== undefined && (0, exports.patternedSpecial)(x, y, height, seed)) {
        features.push(new Special(terrain));
    }
    if ((terrain instanceof Terrains_1.Grassland || terrain instanceof Terrains_1.River) &&
        (0, exports.patternedShield)(x, y)) {
        features.push(new TerrainFeatures_1.Shield(terrain));
    }
    return features;
};
exports.patternedFeatures = patternedFeatures;
exports.default = exports.patternedFeatures;
//# sourceMappingURL=patterned.js.map
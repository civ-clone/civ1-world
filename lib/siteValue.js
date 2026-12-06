"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.siteValue = exports.squareWeights = void 0;
const Terrains_1 = require("../Terrains");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const TerrainFeatures_1 = require("../TerrainFeatures");
const civ1Distance_1 = require("./civ1Distance");
/**
 * What one square is worth to a city working it, by its terrain, then with its special (civd `WORLDGEN.C` ~441
 * `score_sites`'s `weights`): food × 3 + trade, + shields × 2 except on Grassland and River, + a Mine's bonus, or else
 * twice an Irrigation's (`GAME.C` `terrains` and `work_rules`). River's Mine "bonus" of none wins over its
 * Irrigation's, as `work_rules` has it.
 */
exports.squareWeights = [
    [Terrains_1.Desert, 3, 12],
    [Terrains_1.Plains, 7, 11],
    [Terrains_1.Grassland, 8, 8],
    [Terrains_1.Forest, 7, 13],
    [Terrains_1.Hills, 6, 10],
    [Terrains_1.Mountains, 3, 9],
    [Terrains_1.Tundra, 3, 9],
    [Terrains_1.Arctic, 0, 6],
    [Terrains_1.Swamp, 3, 11],
    [Terrains_1.Jungle, 3, 7],
    [Terrains_1.Ocean, 5, 11],
    [Terrains_1.River, 7, 7],
];
const isStartTerrain = (terrain) => terrain instanceof Terrains_1.Grassland ||
    terrain instanceof Terrains_1.Plains ||
    terrain instanceof Terrains_1.River;
const featuresOf = (tile, terrainFeatureRegistry) => terrainFeatureRegistry.getByTerrain(tile.terrain());
const hasShield = (tile, terrainFeatureRegistry) => featuresOf(tile, terrainFeatureRegistry).some((feature) => feature instanceof TerrainFeatures_1.Shield);
const squareWeight = (tile, terrainFeatureRegistry) => {
    const terrain = tile.terrain(), weights = exports.squareWeights.find(([TerrainType]) => terrain instanceof TerrainType);
    if (!weights) {
        return 0;
    }
    const [, plain, special] = weights, features = featuresOf(tile, terrainFeatureRegistry), hasSpecial = features.some((feature) => !(feature instanceof TerrainFeatures_1.Shield));
    // Grassland and River with a shield score 2 more.
    return ((hasSpecial ? special : plain) +
        ((terrain instanceof Terrains_1.Grassland || terrain instanceof Terrains_1.River) &&
            hasShield(tile, terrainFeatureRegistry)
            ? 2
            : 0));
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
const siteValue = (tile, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance) => {
    const height = tile.map().height();
    if (tile.y() < 2 ||
        tile.y() >= height - 2 ||
        !isStartTerrain(tile.terrain())) {
        return 0;
    }
    const total = tile
        .getSurroundingArea(2)
        .entries()
        .filter((square) => (0, civ1Distance_1.default)(tile, square) <= 2)
        .reduce((total, square) => {
        const weight = squareWeight(square, terrainFeatureRegistry);
        if (square === tile) {
            return total + weight * 4;
        }
        return total + (tile.isNeighbourOf(square) ? weight * 2 : weight);
    }, 0);
    const centrePenalty = !(tile.terrain() instanceof Terrains_1.Plains) &&
        !hasShield(tile, terrainFeatureRegistry)
        ? 16
        : 0;
    return (Math.floor(Math.min(Math.max(Math.trunc((total - centrePenalty - 120) / 8), 1), 15) /
        2) + 8);
};
exports.siteValue = siteValue;
exports.default = exports.siteValue;
//# sourceMappingURL=siteValue.js.map
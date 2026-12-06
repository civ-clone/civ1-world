"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.PATTERNED_FEATURES = void 0;
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const Built_1 = require("@civ-clone/core-world/Rules/Built");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const High_1 = require("@civ-clone/core-rule/Priorities/High");
const patterned_1 = require("../../lib/patterned");
const core_random_1 = require("@civ-clone/core-random");
exports.PATTERNED_FEATURES = 'civ1-world:world/built/patterned-features';
/**
 * Once the world is made, every square is given the features its position gives its terrain in v474.05: special
 * resources by the world's seed, drawn here, and Grassland's and River's Shields by their own pattern (`lib/patterned`,
 * civ-clone/web-renderer#1307). A feature the terrain already has, from a generator say, isn't given twice. Superseded
 * by civ1-enhanced's "special resources at random", under which each terrain rolls for its own when it is made.
 *
 * It runs ahead of every other `Built` rule, so that what they read of a square, civ1-player's ranking of start squares
 *  say, already has its features, and it clears each square's cached yields once it has given it any.
 */
const getRules = (terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, randomNumberGenerator = core_random_1.instance) => [
    new Built_1.default(exports.PATTERNED_FEATURES, new High_1.default(), new Effect_1.default((world) => {
        const seed = world.seed(randomNumberGenerator), height = world.height();
        world.entries().forEach((tile) => {
            const terrain = tile.terrain(), existing = terrainFeatureRegistry.getByTerrain(terrain), features = (0, patterned_1.default)(terrain, tile.x(), tile.y(), height, seed).filter((feature) => !existing.some((other) => other.constructor === feature.constructor));
            if (features.length > 0) {
                terrainFeatureRegistry.register(...features);
                tile.clearYieldCache(null);
            }
        });
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=built.js.map
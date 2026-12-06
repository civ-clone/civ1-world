"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useRandomFeatures = void 0;
const feature_1 = require("../../Rules/Terrain/feature");
const terrain_changed_1 = require("../../Rules/Tile/terrain-changed");
const built_1 = require("../../Rules/World/built");
/**
 * Plays `game`, already registered, with special resources placed at random, as civ1-enhanced's set does: the
 * patterned rules off, and the random rolls and their conversions registered (civ-clone/web-renderer#1307). The tests
 * that use this are about those rolls. Returns what puts the game back, for a shared game such as `defaultGame`.
 */
const useRandomFeatures = (game) => {
    const patterned = [built_1.PATTERNED_FEATURES, terrain_changed_1.PATTERNED_TERRAIN_CHANGED], random = [
        ...(0, feature_1.default)(game.terrainFeatures),
        ...(0, terrain_changed_1.getRandomFeatureRules)(game.terrainFeatures),
    ];
    patterned.forEach((id) => game.rules.disableById(id));
    game.rules.register(...random);
    return () => {
        game.rules.unregister(...random);
        patterned.forEach((id) => game.rules.enableById(id));
    };
};
exports.useRandomFeatures = useRandomFeatures;
exports.default = exports.useRandomFeatures;
//# sourceMappingURL=randomFeatures.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
const Requirements_1 = require("./Requirements");
const available_1 = require("./Rules/TileImprovement/available");
const built_1 = require("./Rules/TileImprovement/built");
const created_1 = require("./Rules/Terrain/created");
const distribution_1 = require("./Rules/Terrain/distribution");
const distribution_groups_1 = require("./Rules/Terrain/distribution-groups");
const pillaged_1 = require("./Rules/TileImprovement/pillaged");
const removed_1 = require("./Rules/TileImprovement/removed");
const pick_start_tile_1 = require("./Rules/Player/pick-start-tile");
const start_1 = require("./Rules/Engine/start");
const terrain_changed_1 = require("./Rules/Tile/terrain-changed");
const global_warming_1 = require("./Rules/Turn/global-warming");
const yield_1 = require("./Rules/Tile/yield");
const yield_modifier_1 = require("./Rules/Tile/yield-modifier");
const built_2 = require("./Rules/World/built");
const pick_generator_1 = require("./Rules/WorldGenerator/pick-generator");
const civ1_game_1 = require("@civ-clone/civ1-game");
const register = (game) => {
    // Where tile improvements can go, from the entries in `Requirements`: their rules come first, as they always did
    //  (civ-clone/web-renderer#37).
    game.requirements.add((0, available_1.deriveAvailableRules)(game.playerResearch, game.tileImprovements), ...Requirements_1.default);
    game.rules.register(...(0, built_1.default)(game.tileImprovements, game.engine), ...(0, created_1.default)(game.rules, game.availableTerrainFeatures), ...(0, distribution_1.default)(), ...(0, distribution_groups_1.default)(), ...(0, pillaged_1.default)(game.tileImprovements, game.engine), ...(0, removed_1.default)(game.tileImprovements, game.engine), ...(0, pick_start_tile_1.default)(game.earthStartTiles, game.engine, game.rng, game.goodyHuts, game.terrainFeatures, game.rules), ...(0, start_1.default)(game.rules, game.engine, game.landMasses), ...(0, terrain_changed_1.default)(game.terrainFeatures, game.players, game.tileImprovements, game.rules, game.rng, game.engine), ...(0, yield_1.default)(game.tileImprovements, game.terrainFeatures), ...(0, global_warming_1.default)(game.engine, game.goodyHuts, game.pendingEffects, game.rules, game.tileImprovements, game.turn, 
    // The world a warming changes: there is one, and the land masses are of it.
    () => { var _a, _b, _c; return (_c = (_b = (_a = game.landMasses.entries()[0]) === null || _a === void 0 ? void 0 : _a.tiles()[0]) === null || _b === void 0 ? void 0 : _b.map()) !== null && _c !== void 0 ? _c : null; }), ...(0, yield_modifier_1.default)(game.tileImprovements, game.playerGovernments), ...(0, pick_generator_1.default)(game.generators, game.engine, game.rng), 
    // v474.05 places special resources and Grassland's Shields by position (civ-clone/web-renderer#1307). The random
    //  rolls (`Rules/Terrain/feature`, and `getRandomFeatureRules` in `Rules/Tile/terrain-changed`) are civ1-enhanced's
    //  to register, as the "special resources at random" set in place of these.
    ...(0, built_2.default)(game.terrainFeatures, game.rng));
};
exports.register = register;
// The plugin loader imports each package for this side effect. Until it passes
// a `Game` of its own, dropping it would produce a game with silently absent
// rules — no error, just wrong behaviour.
(0, exports.register)(civ1_game_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map
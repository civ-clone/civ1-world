"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.WARMED_TERRAIN_RULE = exports.WARMING_STRIKE_RULE = exports.WARMING_WARNING_RULE = exports.WARMING_LEVEL_RULE = exports.WARMING_TARGET_RULE = exports.GLOBAL_WARMING_RULE = exports.GOODY_HUT_REMOVED = void 0;
const globalWarming_1 = require("../../lib/globalWarming");
const level_1 = require("@civ-clone/base-global-warming/lib/level");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const End_1 = require("@civ-clone/core-turn-based-game/Rules/End");
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const Terrains_1 = require("../../Terrains");
const TileImprovements_1 = require("../../TileImprovements");
const WarmedTerrain_1 = require("@civ-clone/base-global-warming/Rules/WarmedTerrain");
const WarmingLevel_1 = require("@civ-clone/base-global-warming/Rules/WarmingLevel");
const WarmingStrike_1 = require("@civ-clone/base-global-warming/Rules/WarmingStrike");
const WarmingTarget_1 = require("@civ-clone/base-global-warming/Rules/WarmingTarget");
const WarmingWarning_1 = require("@civ-clone/base-global-warming/Rules/WarmingWarning");
const globalWarming_2 = require("@civ-clone/base-global-warming/lib/globalWarming");
/** Emitted for each hut a warming removes, with the hut. */
exports.GOODY_HUT_REMOVED = 'goody-hut:removed';
exports.GLOBAL_WARMING_RULE = 'civ1-world:turn/end/global-warming';
exports.WARMING_TARGET_RULE = 'civ1-world:global-warming/target';
exports.WARMING_LEVEL_RULE = 'civ1-world:global-warming/level';
exports.WARMING_WARNING_RULE = 'civ1-world:global-warming/warning';
exports.WARMING_STRIKE_RULE = 'civ1-world:global-warming/strike';
exports.WARMED_TERRAIN_RULE = 'civ1-world:global-warming/terrain';
// What a warming does to `tile` (`lib/globalWarming`), counting the Ocean among the squares round it.
const warmedTile = (tile, warmings) => (0, globalWarming_1.warmed)(tile.terrain(), tile.x(), tile.y(), tile
    .getNeighbours()
    .filter((neighbour) => neighbour.terrain() instanceof Terrains_1.Ocean).length, warmings, tile.map().topology().directions().length);
// v474.05's global warming (civd `TURN.C:604-611`, `WORLDGEN.C` `global_warming`, civ-clone/web-renderer#365), on
//  base-global-warming, which keeps the level and the number of warmings in the save. Every polluted square counts,
//  whoever can see it. Each round, once everyone has moved:
//  - the level moves one step towards `2 × polluted − 4 × warmings`, between 0 and 99;
//  - at 12, with more than 6 squares polluted, scientists warn, on every round it stands at 12;
//  - above 16 the world warms: coasts flood and squares inland dry out (`lib/globalWarming`), and the level goes back
//    to 0. A flooded square loses its Irrigation and Mine (`Rules/Tile/terrain-changed`), and a hut on a square the
//    warming picked goes, where the terrain stayed as it was too.
const getRules = (engine, goodyHutRegistry, pendingEffectRegistry, ruleRegistry, tileImprovementRegistry, turn, world) => [
    // After the round's other `End` rules (`Low`). v474.05 updates it after the Barbarians' uprising, which here comes
    //  as the next round starts: neither reads the other.
    new End_1.default(exports.GLOBAL_WARMING_RULE, new Priorities_1.Low(), new Effect_1.default(() => {
        var _a, _b, _c;
        const update = (0, globalWarming_2.default)({
            Pollution: TileImprovements_1.Pollution,
            engine,
            pendingEffectRegistry,
            ruleRegistry,
            tileImprovementRegistry,
            turn,
            world,
        });
        if (update === null || !update.struck) {
            return;
        }
        // The squares this warming picked: those that changed, and the Desert a drought left as Desert. Ocean never
        //  changes, and a Desert only by flooding, so asking again after the change finds the same ones.
        const map = (_c = (_a = world()) !== null && _a !== void 0 ? _a : (_b = update.squares[0]) === null || _b === void 0 ? void 0 : _b.map()) !== null && _c !== void 0 ? _c : null, picked = new Set([
            ...update.changed,
            ...(map === null ? [] : map.entries()).filter((tile) => warmedTile(tile, update.warmings - 1).touched),
        ]);
        picked.forEach((tile) => {
            const hut = goodyHutRegistry.getByTile(tile);
            if (hut !== null) {
                goodyHutRegistry.unregister(hut);
                // The square may not be among the warming's changed ones (a Desert that stayed Desert), so a client is told
                //  of each hut that goes.
                engine.emit(exports.GOODY_HUT_REMOVED, hut);
            }
        });
    })),
    new WarmingTarget_1.default(exports.WARMING_TARGET_RULE, new Effect_1.default((polluted, warmings) => 2 * polluted - 4 * warmings)),
    new WarmingLevel_1.default(exports.WARMING_LEVEL_RULE, new Effect_1.default((0, level_1.stepToward)(1, 0, globalWarming_1.MAXIMUM_LEVEL))),
    new WarmingWarning_1.default(exports.WARMING_WARNING_RULE, new Effect_1.default((0, level_1.atLevel)(globalWarming_1.WARNING_LEVEL, globalWarming_1.WARNING_SQUARES))),
    new WarmingStrike_1.default(exports.WARMING_STRIKE_RULE, new Effect_1.default((0, level_1.aboveLevel)(globalWarming_1.WARMING_LEVEL))),
    new WarmedTerrain_1.default(exports.WARMED_TERRAIN_RULE, new Effect_1.default((tile, warmings) => warmedTile(tile, warmings).terrain)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=global-warming.js.map
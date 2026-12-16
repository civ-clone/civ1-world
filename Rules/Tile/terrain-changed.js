"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.getRandomFeatureRules = exports.EMIT = exports.CLEAR_YIELD_CACHE = exports.PATTERNED_TERRAIN_CHANGED = exports.CLEAR_IRRIGATION_AND_MINE = exports.WARMED = exports.TO_GRASSLAND = exports.TO_FOREST = exports.FOREST_TO_PLAINS = void 0;
const Terrains_1 = require("../../Terrains");
const TerrainFeatures_1 = require("../../TerrainFeatures");
const Engine_1 = require("@civ-clone/core-engine/Engine");
const PlayerRegistry_1 = require("@civ-clone/core-player/PlayerRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const TileImprovementRegistry_1 = require("@civ-clone/core-tile-improvement/TileImprovementRegistry");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const replaceFeatures_1 = require("@civ-clone/base-terrain-feature/lib/replaceFeatures");
const TileImprovements_1 = require("../../TileImprovements");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Feature_1 = require("@civ-clone/core-terrain-feature/Rules/Feature");
const feature_1 = require("../Terrain/feature");
const Priorities_1 = require("@civ-clone/core-rule/Priorities");
const patterned_1 = require("../../lib/patterned");
const core_random_1 = require("@civ-clone/core-random");
const Removed_1 = require("@civ-clone/core-tile-improvement/Rules/Removed");
const TerrainChanged_1 = require("@civ-clone/core-world/Rules/TerrainChanged");
const changesTerrain_1 = require("@civ-clone/base-terrain-feature/lib/changesTerrain");
exports.FOREST_TO_PLAINS = 'civ1-world:terrain-changed/forest-to-plains';
exports.TO_FOREST = 'civ1-world:terrain-changed/to-forest';
exports.TO_GRASSLAND = 'civ1-world:terrain-changed/to-grassland';
exports.WARMED = 'civ1-world:terrain-changed/warmed';
exports.CLEAR_IRRIGATION_AND_MINE = 'civ1-world:terrain-changed/clear-irrigation-and-mine';
exports.PATTERNED_TERRAIN_CHANGED = 'civ1-world:terrain-changed/patterned-features';
exports.CLEAR_YIELD_CACHE = 'civ1-world:terrain-changed/clear-yield-cache';
exports.EMIT = 'civ1-world:terrain-changed/emit';
// The changes global warming makes that no unit does, and the special each new terrain has for a square that had one.
//  Forest to Plains is a unit's change too (`FOREST_TO_PLAINS`).
const warmedSpecials = [
    [Terrains_1.Desert, Terrains_1.Swamp, TerrainFeatures_1.Oil],
    [Terrains_1.Plains, Terrains_1.Swamp, TerrainFeatures_1.Oil],
    [Terrains_1.Grassland, Terrains_1.Swamp, TerrainFeatures_1.Oil],
    [Terrains_1.Forest, Terrains_1.Jungle, TerrainFeatures_1.Gems],
    [Terrains_1.Plains, Terrains_1.Desert, TerrainFeatures_1.Oasis],
    [Terrains_1.Grassland, Terrains_1.Plains, null],
];
/**
 * A `TerrainChanged` effect for a unit converting a square's terrain: the new
 * terrain is made before it is set, and made terrain rolls for its own
 * features (the `Created` rule), so whatever it rolled is taken off it first.
 * Then `replace` decides the square's features from the old terrain's, which
 * are all unregistered (civ-clone/web-renderer#1038).
 *
 * Taking off everything on the new terrain relies on it having just been made
 * for this change, so all it holds is what it rolled. A feature that belongs
 * to the square rather than the terrain (a river, once it is a `Watercourse`
 * feature, G15) must be carried over by `replace`, not stripped here.
 */
const convertFeatures = (terrainFeatureRegistry, replace) => (0, replaceFeatures_1.default)(terrainFeatureRegistry, (features, to, from, tile) => {
    const rolled = terrainFeatureRegistry.getByTerrain(to);
    if (rolled.length > 0) {
        terrainFeatureRegistry.unregister(...rolled);
    }
    return replace(features, to, from, tile);
});
/**
 * What a square's features become when a unit converts its terrain, with special resources placed at random
 * (civ1-enhanced's set): civ1-world doesn't register these, as v474.05 works a square's features out from where it is
 * (`PATTERNED_TERRAIN_CHANGED`, civ-clone/web-renderer#1307). As in
 * Civ1, a special resource stays with the square as the new terrain's own
 * special (civ-clone/web-renderer#281), a square without one stays without one,
 * and every feature of the old terrain is unregistered. Other terrain changes
 * leave the features where they are.
 *
 * TODO: these treat every feature as a special. When rivers arrive as a
 *  `Watercourse` feature (civ-clone/web-renderer#1008, G15), exclude them here
 *  (`isResource` from base-terrain-feature) and carry them over instead.
 */
const getRandomFeatureRules = (terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, randomNumberGenerator = core_random_1.instance) => {
    // The Grassland's Shield roll, built on the registry these rules move features in, so it can never land in another
    //  one, at the odds a Grassland is made with.
    const shieldRules = (0, Feature_1.feature)(Terrains_1.Grassland, TerrainFeatures_1.Shield, feature_1.SHIELD_CHANCE, terrainFeatureRegistry, randomNumberGenerator);
    // High, so they come before civ1-world's own, as they did when civ1-world registered them in front of those.
    return [
        // Clearing a Forest: its Game becomes Horses on the Plains.
        new TerrainChanged_1.default(exports.FOREST_TO_PLAINS, new Priorities_1.High(), new Criterion_1.default((0, changesTerrain_1.default)([Terrains_1.Forest], [Terrains_1.Plains])), new Effect_1.default(convertFeatures(terrainFeatureRegistry, (features, to) => features.length > 0 ? [new TerrainFeatures_1.Horse(to)] : []))),
        // Planting a Forest: Oil, Gems or Horses become Game. Grassland's Shield isn't a special resource, so it doesn't
        //  carry over.
        new TerrainChanged_1.default(exports.TO_FOREST, new Priorities_1.High(), new Criterion_1.default((0, changesTerrain_1.default)([Terrains_1.Plains, Terrains_1.Grassland, Terrains_1.Jungle, Terrains_1.Swamp], [Terrains_1.Forest])), new Effect_1.default(convertFeatures(terrainFeatureRegistry, (features, to) => features.some((feature) => !(feature instanceof TerrainFeatures_1.Shield))
            ? [new TerrainFeatures_1.Game(to)]
            : []))),
        // Clearing a Jungle or a Swamp: its special is lost, and the Grassland rolls for a Shield, here and only here. Any
        //  Shield it was given before (when it was made, or by the conversion itself) has been taken off it, so the odds
        //  are the Shield rule's own whatever made the conversion.
        new TerrainChanged_1.default(exports.TO_GRASSLAND, new Priorities_1.High(), new Criterion_1.default((0, changesTerrain_1.default)([Terrains_1.Jungle, Terrains_1.Swamp], [Terrains_1.Grassland])), new Effect_1.default(convertFeatures(terrainFeatureRegistry, (features, to) => {
            shieldRules
                .filter((rule) => rule.validate(TerrainFeatures_1.Shield, to))
                .forEach((rule) => rule.process(TerrainFeatures_1.Shield, to));
            return [];
        }))),
        // A square global warming changes (`Rules/Turn/global-warming`): its special stays with it as the new terrain's
        //  own, where that has one (a flooded square's Oil, a flooded Forest's Gems, a dried Plains' Oasis), and whatever
        //  the new terrain rolled when it was made is taken off, so a warming rolls for nothing. A Grassland's Shield
        //  isn't a special, and Plains made of a Grassland or a Forest by drought keep none.
        new TerrainChanged_1.default(exports.WARMED, new Priorities_1.High(), new Criterion_1.default((tile, from, to) => warmedSpecials.some(([From, To]) => (0, changesTerrain_1.default)([From], [To])(tile, from, to))), new Effect_1.default(convertFeatures(terrainFeatureRegistry, (features, to, from, tile) => {
            const [, , Special] = warmedSpecials.find(([From, To]) => (0, changesTerrain_1.default)([From], [To])(tile, from, to));
            return Special !== null &&
                features.some((feature) => !(feature instanceof TerrainFeatures_1.Shield))
                ? [new Special(to)]
                : [];
        }))),
    ];
};
exports.getRandomFeatureRules = getRandomFeatureRules;
/**
 * What a square's terrain change does in v474.05: its features are the ones its position gives the new terrain
 * (`PATTERNED_TERRAIN_CHANGED`, civ-clone/web-renderer#1307), its Irrigation and Mine go where Settlers changed it, and
 * its yields are worked out again. Then `tile:terrain-changed` is emitted with the square and both terrains.
 */
const getRules = (terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, playerRegistry = PlayerRegistry_1.instance, tileImprovementRegistry = TileImprovementRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, randomNumberGenerator = core_random_1.instance, engine = Engine_1.instance) => [
    // Whatever the change, the square's features are the ones its position gives the new terrain, as v474.05 works
    //  them out from where the square is rather than keeping them: a special the square has follows it onto the new
    //  terrain, even one a Grassland or River didn't show, and a Grassland's Shield is the square's own. Anything the
    //  new terrain rolled when it was made is taken off it first. Superseded by civ1-enhanced's "special resources at
    //  random", whose rules above carry what the square had instead.
    new TerrainChanged_1.default(exports.PATTERNED_TERRAIN_CHANGED, new Priorities_1.High(), new Effect_1.default((0, replaceFeatures_1.default)(terrainFeatureRegistry, (features, to, from, tile) => {
        const rolled = terrainFeatureRegistry.getByTerrain(to), world = tile.map();
        if (rolled.length > 0) {
            terrainFeatureRegistry.unregister(...rolled);
        }
        return (0, patterned_1.default)(to, tile.x(), tile.y(), world.height(), world.seed(randomNumberGenerator));
    }))),
    // Any of those changes, made by Settlers' irrigate or mine order, takes off the square's Irrigation and Mine, as
    //  v474.05 (civd `CONTROL.C` ~555 and ~593, `unflag(6, ...)`), so neither comes back for free when the terrain is
    //  changed back (civ-clone/web-renderer#1112). Through the `Removed` rules, so the renderer is told. Other terrain
    //  changes keep them: v474.05's global warming clears them only where the square floods, to a Swamp (a Forest that
    //  floods to Jungle has neither), and a drought leaves them. It keys on the terrain, not on who changes it: the
    //  Forest a drought turns to Plains comes through here too, and has neither to lose.
    new TerrainChanged_1.default(exports.CLEAR_IRRIGATION_AND_MINE, new Criterion_1.default((tile, from, to) => (0, changesTerrain_1.default)([Terrains_1.Forest], [Terrains_1.Plains])(tile, from, to) ||
        (0, changesTerrain_1.default)([Terrains_1.Plains, Terrains_1.Grassland, Terrains_1.Jungle, Terrains_1.Swamp], [Terrains_1.Forest])(tile, from, to) ||
        (0, changesTerrain_1.default)([Terrains_1.Jungle, Terrains_1.Swamp], [Terrains_1.Grassland])(tile, from, to) ||
        // A coast flooded by global warming (`Rules/Turn/global-warming`): nothing else makes a Swamp.
        (0, changesTerrain_1.default)([Terrains_1.Desert, Terrains_1.Plains, Terrains_1.Grassland], [Terrains_1.Swamp])(tile, from, to)), new Effect_1.default((tile) => tileImprovementRegistry
        .getByTile(tile)
        .filter((improvement) => improvement instanceof TileImprovements_1.Irrigation || improvement instanceof TileImprovements_1.Mine)
        .forEach((improvement) => {
        ruleRegistry.process(Removed_1.default, tile, improvement);
    }))),
    // Nothing else works a square's yields out again when its terrain changes (`Tile.setTerrain` doesn't, and nothing
    //  clears the cache at the start of a turn), so the old terrain's yields would stay, for nobody and for each player.
    new TerrainChanged_1.default(exports.CLEAR_YIELD_CACHE, new Effect_1.default((tile) => {
        tile.clearYieldCache(null);
        playerRegistry.forEach((player) => tile.clearYieldCache(player));
    })),
    // Says so, as a tile improvement's rules do: nothing else tells the renderer that the square has changed
    //  (civ-clone/web-renderer#645). Last, so whoever hears it finds the square as it is now.
    new TerrainChanged_1.default(exports.EMIT, new Effect_1.default((tile, from, to) => {
        engine.emit('tile:terrain-changed', tile, from, to);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=terrain-changed.js.map
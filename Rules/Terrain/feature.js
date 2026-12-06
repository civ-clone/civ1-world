"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.FEATURE_RULES = exports.SPECIAL_CHANCE = exports.SHIELD_CHANCE = void 0;
const Terrains_1 = require("../../Terrains");
const TerrainFeatures_1 = require("../../TerrainFeatures");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Feature_1 = require("@civ-clone/core-terrain-feature/Rules/Feature");
const core_random_1 = require("@civ-clone/core-random");
// How often a Grassland (or River) square has a Shield. The Grassland a Jungle or a Swamp is cleared to rolls at the
//  same odds (`Rules/Tile/terrain-changed`).
exports.SHIELD_CHANCE = 0.5;
// How often any other terrain has its special resource.
exports.SPECIAL_CHANCE = 0.2;
/**
 * Each random roll's id: a special or Shield, at its odds, for one terrain. v474.05 places none of these at random
 * (`lib/patterned`, civ-clone/web-renderer#1307), so civ1-world doesn't register them: civ1-enhanced's "special
 * resources at random" set does, in place of the patterned rules.
 */
exports.FEATURE_RULES = {
    'civ1-world:terrain/feature/coal-on-hills': [TerrainFeatures_1.Coal, exports.SPECIAL_CHANCE, Terrains_1.Hills],
    'civ1-world:terrain/feature/fish-in-ocean': [TerrainFeatures_1.Fish, exports.SPECIAL_CHANCE, Terrains_1.Ocean],
    'civ1-world:terrain/feature/game-in-forest': [TerrainFeatures_1.Game, exports.SPECIAL_CHANCE, Terrains_1.Forest],
    'civ1-world:terrain/feature/game-on-tundra': [TerrainFeatures_1.Game, exports.SPECIAL_CHANCE, Terrains_1.Tundra],
    'civ1-world:terrain/feature/gems-in-jungle': [TerrainFeatures_1.Gems, exports.SPECIAL_CHANCE, Terrains_1.Jungle],
    'civ1-world:terrain/feature/gold-in-mountains': [
        TerrainFeatures_1.Gold,
        exports.SPECIAL_CHANCE,
        Terrains_1.Mountains,
    ],
    'civ1-world:terrain/feature/horses-on-plains': [
        TerrainFeatures_1.Horse,
        exports.SPECIAL_CHANCE,
        Terrains_1.Plains,
    ],
    'civ1-world:terrain/feature/oasis-in-desert': [TerrainFeatures_1.Oasis, exports.SPECIAL_CHANCE, Terrains_1.Desert],
    'civ1-world:terrain/feature/oil-in-swamp': [TerrainFeatures_1.Oil, exports.SPECIAL_CHANCE, Terrains_1.Swamp],
    'civ1-world:terrain/feature/seals-on-arctic': [TerrainFeatures_1.Seal, exports.SPECIAL_CHANCE, Terrains_1.Arctic],
    'civ1-world:terrain/feature/shield-on-grassland': [
        TerrainFeatures_1.Shield,
        exports.SHIELD_CHANCE,
        Terrains_1.Grassland,
    ],
    'civ1-world:terrain/feature/shield-on-river': [TerrainFeatures_1.Shield, exports.SHIELD_CHANCE, Terrains_1.River],
};
/**
 * The random rolls, as `core-terrain-feature`'s `feature()` makes them (the feature asked for, the terrain, then the
 * roll, so nothing is drawn for a terrain the rule isn't for), each with its id from `FEATURE_RULES`.
 */
const getRules = (terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, randomNumberGenerator = core_random_1.instance) => Object.entries(exports.FEATURE_RULES).map(([id, [FeatureType, chance, TerrainType]]) => new Feature_1.default(id, new Criterion_1.default((TerrainFeatureType) => TerrainFeatureType === FeatureType), new Criterion_1.default((TerrainFeatureType, terrain) => terrain instanceof TerrainType), new Criterion_1.default(() => randomNumberGenerator() <= chance), new Effect_1.default((TerrainFeatureType, terrain) => terrainFeatureRegistry.register(new TerrainFeatureType(terrain)))));
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=feature.js.map
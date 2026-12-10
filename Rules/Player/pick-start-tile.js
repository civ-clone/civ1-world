"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.pickStartTile = exports.pickSite = exports.minimumBuildableTiles = void 0;
const EarthStartTileRegistry_1 = require("@civ-clone/civ1-earth-generator/EarthStartTileRegistry");
const Engine_1 = require("@civ-clone/core-engine/Engine");
const GoodyHutRegistry_1 = require("@civ-clone/core-goody-hut/GoodyHutRegistry");
const Terrains_1 = require("../../Terrains");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const EarthStartTile_1 = require("@civ-clone/civ1-earth-generator/EarthStartTile");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const PickStartTile_1 = require("@civ-clone/core-world-generator/Rules/PickStartTile");
const civ1Distance_1 = require("../../lib/civ1Distance");
const earth_1 = require("../../lib/earth");
const siteValue_1 = require("../../lib/siteValue");
const StartTileAllowed_1 = require("@civ-clone/core-world-generator/Rules/StartTileAllowed");
const core_random_1 = require("@civ-clone/core-random");
// v474.05 only starts a civilization on a continent with at least this many
// Grassland, Plains or River tiles.
exports.minimumBuildableTiles = 32;
const isStartTerrain = (tile) => [Terrains_1.Grassland, Terrains_1.Plains, Terrains_1.River].some((TerrainType) => tile.terrain() instanceof TerrainType);
/**
 * Where a civilization is put, as v474.05 looks for it (civd `NEWGAME.C` ~238, `init_civ`, the one loop for a start and
 * for a civilization coming back): a square of land with no hut, worth at least 12 as a city site (`lib/siteValue`), at
 * least 10 from every square of `away`, on a continent with `room` Grassland, Plains or River squares, and away from
 * the map's edges, and that every `StartTileAllowed` rule (core-world-generator) allows: an add-on's rules keep a
 * player off a square it puts something on. Its 2,000 random tries relax the site by 1 every 32, and the distance and
 * the room by 1 every 64.
 * Here each step is tried in turn, choosing at random among the squares that pass (civ-clone/web-renderer#289).
 * `undefined` when no square passes even the last step.
 */
const pickSite = ({ width, height, landMasses, away, goodyHutRegistry, terrainFeatureRegistry, randomNumberGenerator, room: roomAsked = exports.minimumBuildableTiles, excludes = () => false, ruleRegistry = RuleRegistry_1.instance, }) => {
    // v474.05 tries x 8-71 of its 80 columns and y 8-41 of its 50 rows: never within 8 squares of an edge. Scaled to
    //  this map.
    const xMargin = Math.floor((width * 8) / 80), yMargin = Math.floor((height * 8) / 50), huts = new Set(goodyHutRegistry.entries().map((goodyHut) => goodyHut.tile())), 
    // A continent's room leaves out the outer 2 columns and rows, as v474.05 counts it over x 2-77 and y 2-47 (civd
    //  `WORLDGEN.C` `score_sites`): the reach of a city's squares, so 2 on a bigger map too, and less only on a map
    //  smaller than v474.05's. v474.05 counts it once, as the world is made: here it is the land as it stands, so
    //  terrain changed in play counts (civ-clone/web-renderer#1756).
    xRoomMargin = Math.min(2, Math.floor((width * 2) / 80)), yRoomMargin = Math.min(2, Math.floor((height * 2) / 50)), room = new Map(landMasses.map((landMass) => [
        landMass,
        landMass
            .tiles()
            .filter((tile) => isStartTerrain(tile) &&
            tile.x() >= xRoomMargin &&
            tile.x() < width - xRoomMargin &&
            tile.y() >= yRoomMargin &&
            tile.y() < height - yRoomMargin).length,
    ])), land = landMasses
        .flatMap((landMass) => landMass.tiles().map((tile) => [tile, landMass]))
        .filter(([tile, landMass]) => tile.isLand() &&
        tile.x() >= xMargin &&
        tile.x() < width - xMargin &&
        tile.y() >= yMargin &&
        tile.y() < height - yMargin &&
        !huts.has(tile) &&
        // Never on one of them, which v474.05 would take once the distance it asks for reaches 0.
        !away.includes(tile) &&
        !excludes(tile, landMass) &&
        (0, StartTileAllowed_1.startTileAllowed)(tile, ruleRegistry)), values = new Map(land.map(([tile]) => [
        tile,
        (0, siteValue_1.default)(tile, terrainFeatureRegistry),
    ])), nearest = new Map(land.map(([tile]) => [
        tile,
        away.reduce((nearest, other) => Math.min(nearest, (0, civ1Distance_1.default)(tile, other)), Infinity),
    ]));
    for (let tries = 0; tries <= 2000; tries += 32) {
        const minimumValue = 12 - Math.floor(tries / 32), minimumDistance = 10 - Math.floor(tries / 64), minimumRoom = roomAsked - Math.floor(tries / 64), candidates = land
            .filter(([tile, landMass]) => {
            var _a;
            return ((_a = room.get(landMass)) !== null && _a !== void 0 ? _a : 0) >= minimumRoom &&
                values.get(tile) >= minimumValue &&
                nearest.get(tile) >= minimumDistance;
        })
            .map(([tile]) => tile);
        if (candidates.length > 0) {
            return candidates[Math.floor(candidates.length * randomNumberGenerator())];
        }
    }
    return undefined;
};
exports.pickSite = pickSite;
/**
 * Where the next civilization starts (`pickSite`): at least 10 from every start square already used, on a continent
 * with 32 Grassland, Plains or River squares. `undefined` when no square passes even the last step: no land away from
 * the edges, with no hut and no start on it, on a continent with any Grassland, Plains or River.
 */
const pickStartTile = (world, usedStartSquares, goodyHutRegistry, terrainFeatureRegistry, randomNumberGenerator, ruleRegistry = RuleRegistry_1.instance) => (0, exports.pickSite)({
    width: world.width(),
    height: world.height(),
    landMasses: world.landMasses(),
    away: usedStartSquares,
    goodyHutRegistry,
    terrainFeatureRegistry,
    randomNumberGenerator,
    ruleRegistry,
});
exports.pickStartTile = pickStartTile;
// The worlds start squares have been looked for on: the client shows that it's happening (`world:generate-start-tiles`)
//  once per world.
const announced = new WeakSet();
const getRules = (earthStartTileRegistry = EarthStartTileRegistry_1.instance, engine = Engine_1.instance, randomNumberGenerator = core_random_1.instance, goodyHutRegistry = GoodyHutRegistry_1.instance, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance) => [
    new PickStartTile_1.default(new Effect_1.default((world, player, usedStartSquares) => {
        if ((0, earth_1.default)(world)) {
            let start = null;
            try {
                start = earthStartTileRegistry.getStartTileByCivilizationAndWorld(player.civilization().sourceClass(), world);
            }
            catch (e) {
                // TODO: The Civilization isn't registered, this might pose problems if the random selection are fixed start
                //  tiles, ideally we'd defer this selection until other `Player`s have picked.
            }
            // The map's start, unless an add-on's `StartTileAllowed` rules rule it out: then that civilization is placed as
            //  one without a start of its own is.
            if (start !== null && (0, StartTileAllowed_1.startTileAllowed)(start, ruleRegistry)) {
                return start;
            }
            // The start tiles the other civilizations have on this map: off the square grid, not every one has one.
            usedStartSquares.push(...earthStartTileRegistry
                .entries()
                .map((startTile) => startTile instanceof EarthStartTile_1.default
                ? startTile.startTileForMapOrNull(world)
                : // Another kind knows only the square map's start.
                    world.topologyId() === 'square'
                        ? startTile.startTileForMap(world)
                        : null)
                .filter((tile) => tile !== null));
        }
        if (!announced.has(world)) {
            announced.add(world);
            engine.emit('world:generate-start-tiles');
        }
        // core-world-generator's rule is typed for a `Tile`. With none, the game's `seatPlayers` stops with "Not enough
        //  `startingSquare`s", as it did when the old picker found none.
        return (0, exports.pickStartTile)(world, usedStartSquares, goodyHutRegistry, terrainFeatureRegistry, randomNumberGenerator, ruleRegistry);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=pick-start-tile.js.map
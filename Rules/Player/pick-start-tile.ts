import {
  EarthStartTileRegistry,
  instance as earthStartTileRegistryInstance,
} from '@civ-clone/civ1-earth-generator/EarthStartTileRegistry';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  GoodyHutRegistry,
  instance as goodyHutRegistryInstance,
} from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import { Grassland, Plains, River } from '../../Terrains';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import EarthStartTile from '@civ-clone/civ1-earth-generator/EarthStartTile';
import Effect from '@civ-clone/core-rule/Effect';
import PickStartTile from '@civ-clone/core-world-generator/Rules/PickStartTile';
import Player from '@civ-clone/core-player/Player';
import LandMass from '@civ-clone/core-world/LandMass';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import civ1Distance from '../../lib/civ1Distance';
import isEarth from '../../lib/earth';
import siteValue from '../../lib/siteValue';
import { instance as rngInstance } from '@civ-clone/core-random';

// v474.05 only starts a civilization on a continent with at least this many
// Grassland, Plains or River tiles.
export const minimumBuildableTiles = 32;

const isStartTerrain = (tile: Tile): boolean =>
  [Grassland, Plains, River].some(
    (TerrainType) => tile.terrain() instanceof TerrainType
  );

/**
 * Where the next civilization starts, as v474.05 looks for it (civd `NEWGAME.C` ~238): a square of land with no hut,
 * worth at least 12 as a city site (`lib/siteValue`), at least 10 from every start square already used, on a continent
 * with 32 Grassland, Plains or River squares, and away from the map's edges. Its 2,000 random tries relax the site by
 * 1 every 32, and the distance and the room by 1 every 64. Here each step is tried in turn, choosing at random among the
 * squares that pass, as civ1-game-end's `respawnSite` does (civ-clone/web-renderer#289). `undefined` when no square
 * passes even the last step: no land away from the edges, with no hut and no start on it, on a continent with any
 * Grassland, Plains or River.
 */
export const pickStartTile = (
  world: World,
  usedStartSquares: Tile[],
  goodyHutRegistry: GoodyHutRegistry,
  terrainFeatureRegistry: TerrainFeatureRegistry,
  randomNumberGenerator: () => number
): Tile | undefined => {
  const height = world.height(),
    width = world.width(),
    // v474.05 tries x 8-71 of its 80 columns and y 8-41 of its 50 rows: never within 8 squares of an edge. Scaled to
    //  this map.
    xMargin = Math.floor((width * 8) / 80),
    yMargin = Math.floor((height * 8) / 50),
    huts = new Set<Tile>(
      goodyHutRegistry.entries().map((goodyHut) => goodyHut.tile())
    ),
    room = new Map<LandMass, number>(
      world
        .landMasses()
        .map((landMass: LandMass) => [
          landMass,
          landMass.tiles().filter(isStartTerrain).length,
        ])
    ),
    land = world
      .landMasses()
      .flatMap((landMass: LandMass): [Tile, LandMass][] =>
        landMass.tiles().map((tile: Tile): [Tile, LandMass] => [tile, landMass])
      )
      .filter(
        ([tile]): boolean =>
          tile.isLand() &&
          tile.x() >= xMargin &&
          tile.x() < width - xMargin &&
          tile.y() >= yMargin &&
          tile.y() < height - yMargin &&
          !huts.has(tile) &&
          // Never on another's start square, which v474.05 would take once the distance it asks for reaches 0.
          !usedStartSquares.includes(tile)
      ),
    values = new Map<Tile, number>(
      land.map(([tile]): [Tile, number] => [
        tile,
        siteValue(tile, terrainFeatureRegistry),
      ])
    ),
    nearest = new Map<Tile, number>(
      land.map(([tile]): [Tile, number] => [
        tile,
        usedStartSquares.reduce(
          (nearest: number, startSquare: Tile): number =>
            Math.min(nearest, civ1Distance(tile, startSquare)),
          Infinity
        ),
      ])
    );

  for (let tries = 0; tries <= 2000; tries += 32) {
    const minimumValue = 12 - Math.floor(tries / 32),
      minimumDistance = 10 - Math.floor(tries / 64),
      minimumRoom = minimumBuildableTiles - Math.floor(tries / 64),
      candidates = land
        .filter(
          ([tile, landMass]): boolean =>
            (room.get(landMass) ?? 0) >= minimumRoom &&
            values.get(tile)! >= minimumValue &&
            nearest.get(tile)! >= minimumDistance
        )
        .map(([tile]): Tile => tile);

    if (candidates.length > 0) {
      return candidates[
        Math.floor(candidates.length * randomNumberGenerator())
      ];
    }
  }

  return undefined;
};

// The worlds start squares have been looked for on: the client shows that it's happening (`world:generate-start-tiles`)
//  once per world.
const announced = new WeakSet<World>();

export const getRules = (
  earthStartTileRegistry: EarthStartTileRegistry = earthStartTileRegistryInstance,
  engine: Engine = engineInstance,
  randomNumberGenerator: () => number = rngInstance,
  goodyHutRegistry: GoodyHutRegistry = goodyHutRegistryInstance,
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance
): PickStartTile[] => [
  new PickStartTile(
    new Effect((world: World, player: Player, usedStartSquares: Tile[]) => {
      if (isEarth(world)) {
        try {
          return earthStartTileRegistry.getStartTileByCivilizationAndWorld(
            player.civilization().sourceClass(),
            world
          );
        } catch (e) {
          // TODO: The Civilization isn't registered, this might pose problems if the random selection are fixed start
          //  tiles, ideally we'd defer this selection until other `Player`s have picked.
          // The start tiles the other civilizations have on this map: off the square grid, not every one has one.
          usedStartSquares.push(
            ...earthStartTileRegistry
              .entries()
              .map((startTile) =>
                startTile instanceof EarthStartTile
                  ? startTile.startTileForMapOrNull(world)
                  : // Another kind knows only the square map's start.
                  world.topologyId() === 'square'
                  ? startTile.startTileForMap(world)
                  : null
              )
              .filter((tile): tile is Tile => tile !== null)
          );
        }
      }

      if (!announced.has(world)) {
        announced.add(world);
        engine.emit('world:generate-start-tiles');
      }

      // core-world-generator's rule is typed for a `Tile`. With none, the game's `seatPlayers` stops with "Not enough
      //  `startingSquare`s", as it did when the old picker found none.
      return pickStartTile(
        world,
        usedStartSquares,
        goodyHutRegistry,
        terrainFeatureRegistry,
        randomNumberGenerator
      ) as Tile;
    })
  ),
];

export default getRules;

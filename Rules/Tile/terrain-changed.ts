import {
  Desert,
  Forest,
  Grassland,
  Jungle,
  Plains,
  Swamp,
} from '../../Terrains';
import { Game, Gems, Horse, Oasis, Oil, Shield } from '../../TerrainFeatures';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  PlayerRegistry,
  instance as playerRegistryInstance,
} from '@civ-clone/core-player/PlayerRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  TileImprovementRegistry,
  instance as tileImprovementRegistryInstance,
} from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import replaceFeatures, {
  FeatureReplacer,
} from '@civ-clone/base-terrain-feature/lib/replaceFeatures';
import { Irrigation, Mine } from '../../TileImprovements';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import {
  Feature,
  feature,
} from '@civ-clone/core-terrain-feature/Rules/Feature';
import { SHIELD_CHANCE } from '../Terrain/feature';
import { High } from '@civ-clone/core-rule/Priorities';
import patternedFeatures from '../../lib/patterned';
import { instance as rngInstance } from '@civ-clone/core-random';
import Player from '@civ-clone/core-player/Player';
import Removed from '@civ-clone/core-tile-improvement/Rules/Removed';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainChanged from '@civ-clone/core-world/Rules/TerrainChanged';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import Tile from '@civ-clone/core-world/Tile';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import changesTerrain from '@civ-clone/base-terrain-feature/lib/changesTerrain';

export const FOREST_TO_PLAINS = 'civ1-world:terrain-changed/forest-to-plains';
export const TO_FOREST = 'civ1-world:terrain-changed/to-forest';
export const TO_GRASSLAND = 'civ1-world:terrain-changed/to-grassland';
export const WARMED = 'civ1-world:terrain-changed/warmed';
export const CLEAR_IRRIGATION_AND_MINE =
  'civ1-world:terrain-changed/clear-irrigation-and-mine';
export const PATTERNED_TERRAIN_CHANGED =
  'civ1-world:terrain-changed/patterned-features';
export const CLEAR_YIELD_CACHE = 'civ1-world:terrain-changed/clear-yield-cache';
export const EMIT = 'civ1-world:terrain-changed/emit';

// The changes global warming makes that no unit does, and the special each new terrain has for a square that had one.
//  Forest to Plains is a unit's change too (`FOREST_TO_PLAINS`).
const warmedSpecials: [
  typeof Terrain,
  typeof Terrain,
  typeof TerrainFeature | null
][] = [
  [Desert, Swamp, Oil],
  [Plains, Swamp, Oil],
  [Grassland, Swamp, Oil],
  [Forest, Jungle, Gems],
  [Plains, Desert, Oasis],
  [Grassland, Plains, null],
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
const convertFeatures = (
  terrainFeatureRegistry: TerrainFeatureRegistry,
  replace: FeatureReplacer
): ((tile: Tile, from: Terrain, to: Terrain) => void) =>
  replaceFeatures(
    terrainFeatureRegistry,
    (
      features: TerrainFeature[],
      to: Terrain,
      from: Terrain,
      tile: Tile
    ): TerrainFeature[] => {
      const rolled = terrainFeatureRegistry.getByTerrain(to);

      if (rolled.length > 0) {
        terrainFeatureRegistry.unregister(...rolled);
      }

      return replace(features, to, from, tile);
    }
  );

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
export const getRandomFeatureRules = (
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance,
  randomNumberGenerator: () => number = rngInstance
): TerrainChanged[] => {
  // The Grassland's Shield roll, built on the registry these rules move features in, so it can never land in another
  //  one, at the odds a Grassland is made with.
  const shieldRules: Feature[] = feature(
    Grassland,
    Shield,
    SHIELD_CHANCE,
    terrainFeatureRegistry,
    randomNumberGenerator
  );

  // High, so they come before civ1-world's own, as they did when civ1-world registered them in front of those.
  return [
    // Clearing a Forest: its Game becomes Horses on the Plains.
    new TerrainChanged(
      FOREST_TO_PLAINS,
      new High(),
      new Criterion(changesTerrain([Forest], [Plains])),
      new Effect(
        convertFeatures(
          terrainFeatureRegistry,
          (features: TerrainFeature[], to: Terrain): TerrainFeature[] =>
            features.length > 0 ? [new Horse(to)] : []
        )
      )
    ),
    // Planting a Forest: Oil, Gems or Horses become Game. Grassland's Shield isn't a special resource, so it doesn't
    //  carry over.
    new TerrainChanged(
      TO_FOREST,
      new High(),
      new Criterion(
        changesTerrain([Plains, Grassland, Jungle, Swamp], [Forest])
      ),
      new Effect(
        convertFeatures(
          terrainFeatureRegistry,
          (features: TerrainFeature[], to: Terrain): TerrainFeature[] =>
            features.some(
              (feature: TerrainFeature): boolean => !(feature instanceof Shield)
            )
              ? [new Game(to)]
              : []
        )
      )
    ),
    // Clearing a Jungle or a Swamp: its special is lost, and the Grassland rolls for a Shield, here and only here. Any
    //  Shield it was given before (when it was made, or by the conversion itself) has been taken off it, so the odds
    //  are the Shield rule's own whatever made the conversion.
    new TerrainChanged(
      TO_GRASSLAND,
      new High(),
      new Criterion(changesTerrain([Jungle, Swamp], [Grassland])),
      new Effect(
        convertFeatures(
          terrainFeatureRegistry,
          (features: TerrainFeature[], to: Terrain): TerrainFeature[] => {
            shieldRules
              .filter((rule: Feature): boolean => rule.validate(Shield, to))
              .forEach((rule: Feature): void => rule.process(Shield, to));

            return [];
          }
        )
      )
    ),
    // A square global warming changes (`Rules/Turn/global-warming`): its special stays with it as the new terrain's
    //  own, where that has one (a flooded square's Oil, a flooded Forest's Gems, a dried Plains' Oasis), and whatever
    //  the new terrain rolled when it was made is taken off, so a warming rolls for nothing. A Grassland's Shield
    //  isn't a special, and Plains made of a Grassland or a Forest by drought keep none.
    new TerrainChanged(
      WARMED,
      new High(),
      new Criterion((tile: Tile, from: Terrain, to: Terrain): boolean =>
        warmedSpecials.some(([From, To]): boolean =>
          changesTerrain([From], [To])(tile, from, to)
        )
      ),
      new Effect(
        convertFeatures(
          terrainFeatureRegistry,
          (
            features: TerrainFeature[],
            to: Terrain,
            from: Terrain,
            tile: Tile
          ): TerrainFeature[] => {
            const [, , Special] = warmedSpecials.find(([From, To]): boolean =>
              changesTerrain([From], [To])(tile, from, to)
            )!;

            return Special !== null &&
              features.some(
                (feature: TerrainFeature): boolean =>
                  !(feature instanceof Shield)
              )
              ? [new Special(to)]
              : [];
          }
        )
      )
    ),
  ];
};

/**
 * What a square's terrain change does in v474.05: its features are the ones its position gives the new terrain
 * (`PATTERNED_TERRAIN_CHANGED`, civ-clone/web-renderer#1307), its Irrigation and Mine go where Settlers changed it, and
 * its yields are worked out again. Then `tile:terrain-changed` is emitted with the square and both terrains.
 */
export const getRules = (
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance,
  playerRegistry: PlayerRegistry = playerRegistryInstance,
  tileImprovementRegistry: TileImprovementRegistry = tileImprovementRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  randomNumberGenerator: () => number = rngInstance,
  engine: Engine = engineInstance
): TerrainChanged[] => [
  // Whatever the change, the square's features are the ones its position gives the new terrain, as v474.05 works
  //  them out from where the square is rather than keeping them: a special the square has follows it onto the new
  //  terrain, even one a Grassland or River didn't show, and a Grassland's Shield is the square's own. Anything the
  //  new terrain rolled when it was made is taken off it first. Superseded by civ1-enhanced's "special resources at
  //  random", whose rules above carry what the square had instead.
  new TerrainChanged(
    PATTERNED_TERRAIN_CHANGED,
    new High(),
    new Effect(
      replaceFeatures(
        terrainFeatureRegistry,
        (
          features: TerrainFeature[],
          to: Terrain,
          from: Terrain,
          tile: Tile
        ): TerrainFeature[] => {
          const rolled = terrainFeatureRegistry.getByTerrain(to),
            world = tile.map();

          if (rolled.length > 0) {
            terrainFeatureRegistry.unregister(...rolled);
          }

          return patternedFeatures(
            to,
            tile.x(),
            tile.y(),
            world.height(),
            world.seed(randomNumberGenerator)
          );
        }
      )
    )
  ),
  // Any of those changes, made by Settlers' irrigate or mine order, takes off the square's Irrigation and Mine, as
  //  v474.05 (civd `CONTROL.C` ~555 and ~593, `unflag(6, ...)`), so neither comes back for free when the terrain is
  //  changed back (civ-clone/web-renderer#1112). Through the `Removed` rules, so the renderer is told. Other terrain
  //  changes keep them: v474.05's global warming clears them only where the square floods, to a Swamp (a Forest that
  //  floods to Jungle has neither), and a drought leaves them. It keys on the terrain, not on who changes it: the
  //  Forest a drought turns to Plains comes through here too, and has neither to lose.
  new TerrainChanged(
    CLEAR_IRRIGATION_AND_MINE,
    new Criterion(
      (tile: Tile, from: Terrain, to: Terrain): boolean =>
        changesTerrain([Forest], [Plains])(tile, from, to) ||
        changesTerrain([Plains, Grassland, Jungle, Swamp], [Forest])(
          tile,
          from,
          to
        ) ||
        changesTerrain([Jungle, Swamp], [Grassland])(tile, from, to) ||
        // A coast flooded by global warming (`Rules/Turn/global-warming`): nothing else makes a Swamp.
        changesTerrain([Desert, Plains, Grassland], [Swamp])(tile, from, to)
    ),
    new Effect((tile: Tile): void =>
      tileImprovementRegistry
        .getByTile(tile)
        .filter(
          (improvement: TileImprovement): boolean =>
            improvement instanceof Irrigation || improvement instanceof Mine
        )
        .forEach((improvement: TileImprovement): void => {
          ruleRegistry.process(Removed, tile, improvement);
        })
    )
  ),
  // Nothing else works a square's yields out again when its terrain changes (`Tile.setTerrain` doesn't, and nothing
  //  clears the cache at the start of a turn), so the old terrain's yields would stay, for nobody and for each player.
  new TerrainChanged(
    CLEAR_YIELD_CACHE,
    new Effect((tile: Tile): void => {
      tile.clearYieldCache(null);

      playerRegistry.forEach((player: Player): void =>
        tile.clearYieldCache(player)
      );
    })
  ),
  // Says so, as a tile improvement's rules do: nothing else tells the renderer that the square has changed
  //  (civ-clone/web-renderer#645). Last, so whoever hears it finds the square as it is now.
  new TerrainChanged(
    EMIT,
    new Effect((tile: Tile, from: Terrain, to: Terrain): void => {
      engine.emit('tile:terrain-changed', tile, from, to);
    })
  ),
];

export default getRules;

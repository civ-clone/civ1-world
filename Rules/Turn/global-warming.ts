import {
  MAXIMUM_LEVEL,
  WARMING_LEVEL,
  WARNING_LEVEL,
  WARNING_SQUARES,
  warmed,
} from '../../lib/globalWarming';
import {
  aboveLevel,
  atLevel,
  stepToward,
} from '@civ-clone/base-global-warming/lib/level';
import Effect from '@civ-clone/core-rule/Effect';
import End from '@civ-clone/core-turn-based-game/Rules/End';
import { Engine } from '@civ-clone/core-engine/Engine';
import { GoodyHutRegistry } from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import { Low } from '@civ-clone/core-rule/Priorities';
import { Ocean } from '../../Terrains';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect/PendingEffectRegistry';
import { Pollution } from '../../TileImprovements';
import Rule from '@civ-clone/core-rule/Rule';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import { TileImprovementRegistry } from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import WarmedTerrain from '@civ-clone/base-global-warming/Rules/WarmedTerrain';
import WarmingLevel from '@civ-clone/base-global-warming/Rules/WarmingLevel';
import WarmingStrike from '@civ-clone/base-global-warming/Rules/WarmingStrike';
import WarmingTarget from '@civ-clone/base-global-warming/Rules/WarmingTarget';
import WarmingWarning from '@civ-clone/base-global-warming/Rules/WarmingWarning';
import World from '@civ-clone/core-world/World';
import updateGlobalWarming from '@civ-clone/base-global-warming/lib/globalWarming';

/** Emitted for each hut a warming removes, with the hut. */
export const GOODY_HUT_REMOVED = 'goody-hut:removed';

export const GLOBAL_WARMING_RULE = 'civ1-world:turn/end/global-warming';
export const WARMING_TARGET_RULE = 'civ1-world:global-warming/target';
export const WARMING_LEVEL_RULE = 'civ1-world:global-warming/level';
export const WARMING_WARNING_RULE = 'civ1-world:global-warming/warning';
export const WARMING_STRIKE_RULE = 'civ1-world:global-warming/strike';
export const WARMED_TERRAIN_RULE = 'civ1-world:global-warming/terrain';

// What a warming does to `tile` (`lib/globalWarming`), counting the Ocean among the squares round it.
const warmedTile = (tile: Tile, warmings: number) =>
  warmed(
    tile.terrain(),
    tile.x(),
    tile.y(),
    tile
      .getNeighbours()
      .filter(
        (neighbour: Tile): boolean => neighbour.terrain() instanceof Ocean
      ).length,
    warmings,
    tile.map().topology().directions().length
  );

// v474.05's global warming (civd `TURN.C:604-611`, `WORLDGEN.C` `global_warming`, civ-clone/web-renderer#365), on
//  base-global-warming, which keeps the level and the number of warmings in the save. Every polluted square counts,
//  whoever can see it. Each round, once everyone has moved:
//  - the level moves one step towards `2 × polluted − 4 × warmings`, between 0 and 99;
//  - at 12, with more than 6 squares polluted, scientists warn, on every round it stands at 12;
//  - above 16 the world warms: coasts flood and squares inland dry out (`lib/globalWarming`), and the level goes back
//    to 0. A flooded square loses its Irrigation and Mine (`Rules/Tile/terrain-changed`), and a hut on a square the
//    warming picked goes, where the terrain stayed as it was too.
export const getRules = (
  engine: Engine,
  goodyHutRegistry: GoodyHutRegistry,
  pendingEffectRegistry: PendingEffectRegistry,
  ruleRegistry: RuleRegistry,
  tileImprovementRegistry: TileImprovementRegistry,
  turn: Turn,
  world: () => World | null
): Rule<any, any>[] => [
  // After the round's other `End` rules (`Low`). v474.05 updates it after the Barbarians' uprising, which here comes
  //  as the next round starts: neither reads the other.
  new End(
    GLOBAL_WARMING_RULE,
    new Low(),
    new Effect((): void => {
      const update = updateGlobalWarming({
        Pollution,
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
      const map = world() ?? update.squares[0]?.map() ?? null,
        picked = new Set<Tile>([
          ...update.changed,
          ...(map === null ? [] : map.entries()).filter(
            (tile: Tile): boolean =>
              warmedTile(tile, update.warmings - 1).touched
          ),
        ]);

      picked.forEach((tile: Tile): void => {
        const hut = goodyHutRegistry.getByTile(tile);

        if (hut !== null) {
          goodyHutRegistry.unregister(hut);

          // The square may not be among the warming's changed ones (a Desert that stayed Desert), so a client is told
          //  of each hut that goes.
          engine.emit(GOODY_HUT_REMOVED, hut);
        }
      });
    })
  ),

  new WarmingTarget(
    WARMING_TARGET_RULE,
    new Effect(
      (polluted: number, warmings: number): number =>
        2 * polluted - 4 * warmings
    )
  ),

  new WarmingLevel(
    WARMING_LEVEL_RULE,
    new Effect(stepToward(1, 0, MAXIMUM_LEVEL))
  ),

  new WarmingWarning(
    WARMING_WARNING_RULE,
    new Effect(atLevel(WARNING_LEVEL, WARNING_SQUARES))
  ),

  new WarmingStrike(WARMING_STRIKE_RULE, new Effect(aboveLevel(WARMING_LEVEL))),

  new WarmedTerrain(
    WARMED_TERRAIN_RULE,
    new Effect(
      (tile: Tile, warmings: number): typeof Terrain | null =>
        warmedTile(tile, warmings).terrain
    )
  ),
];

export default getRules;

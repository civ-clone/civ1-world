import { Engine } from '@civ-clone/core-engine/Engine';
import { GoodyHutRegistry } from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import { PendingEffectRegistry } from '@civ-clone/core-pending-effect/PendingEffectRegistry';
import Rule from '@civ-clone/core-rule/Rule';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { TileImprovementRegistry } from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import World from '@civ-clone/core-world/World';
/** Emitted for each hut a warming removes, with the hut. */
export declare const GOODY_HUT_REMOVED = 'goody-hut:removed';
export declare const GLOBAL_WARMING_RULE = 'civ1-world:turn/end/global-warming';
export declare const WARMING_TARGET_RULE = 'civ1-world:global-warming/target';
export declare const WARMING_LEVEL_RULE = 'civ1-world:global-warming/level';
export declare const WARMING_WARNING_RULE = 'civ1-world:global-warming/warning';
export declare const WARMING_STRIKE_RULE = 'civ1-world:global-warming/strike';
export declare const WARMED_TERRAIN_RULE = 'civ1-world:global-warming/terrain';
export declare const getRules: (
  engine: Engine,
  goodyHutRegistry: GoodyHutRegistry,
  pendingEffectRegistry: PendingEffectRegistry,
  ruleRegistry: RuleRegistry,
  tileImprovementRegistry: TileImprovementRegistry,
  turn: Turn,
  world: () => World | null
) => Rule<any, any>[];
export default getRules;

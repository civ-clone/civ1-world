import feature from '../../Rules/Terrain/feature';
import {
  getRandomFeatureRules,
  PATTERNED_TERRAIN_CHANGED,
} from '../../Rules/Tile/terrain-changed';
import { Game } from '@civ-clone/civ1-game';
import { PATTERNED_FEATURES } from '../../Rules/World/built';

/**
 * Plays `game`, already registered, with special resources placed at random, as civ1-enhanced's set does: the
 * patterned rules off, and the random rolls and their conversions registered (civ-clone/web-renderer#1307). The tests
 * that use this are about those rolls. Returns what puts the game back, for a shared game such as `defaultGame`.
 */
export const useRandomFeatures = (game: Game): (() => void) => {
  const patterned = [PATTERNED_FEATURES, PATTERNED_TERRAIN_CHANGED],
    random = [
      ...feature(game.terrainFeatures),
      ...getRandomFeatureRules(game.terrainFeatures),
    ];

  patterned.forEach((id: string): void => game.rules.disableById(id));
  game.rules.register(...random);

  return (): void => {
    game.rules.unregister(...random);
    patterned.forEach((id: string): void => game.rules.enableById(id));
  };
};

export default useRandomFeatures;

import { Game } from '@civ-clone/civ1-game';
/**
 * Plays `game`, already registered, with special resources placed at random, as civ1-enhanced's set does: the
 * patterned rules off, and the random rolls and their conversions registered (civ-clone/web-renderer#1307). The tests
 * that use this are about those rolls. Returns what puts the game back, for a shared game such as `defaultGame`.
 */
export declare const useRandomFeatures: (game: Game) => () => void;
export default useRandomFeatures;

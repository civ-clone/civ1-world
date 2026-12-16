import availableRequirements from './Requirements';
import { deriveAvailableRules } from './Rules/TileImprovement/available';
import built from './Rules/TileImprovement/built';
import created from './Rules/Terrain/created';
import distribution from './Rules/Terrain/distribution';
import distributionGroups from './Rules/Terrain/distribution-groups';
import pillaged from './Rules/TileImprovement/pillaged';
import removed from './Rules/TileImprovement/removed';
import playerPickStartTile from './Rules/Player/pick-start-tile';
import start from './Rules/Engine/start';
import terrainChanged from './Rules/Tile/terrain-changed';
import turnGlobalWarming from './Rules/Turn/global-warming';
import tileYield from './Rules/Tile/yield';
import tileYieldModifier from './Rules/Tile/yield-modifier';
import worldBuilt from './Rules/World/built';
import worldGeneratorPickGenerator from './Rules/WorldGenerator/pick-generator';
import { Game, defaultGame } from '@civ-clone/civ1-game';

export const register = (game: Game): void => {
  // Where tile improvements can go, from the entries in `Requirements`: their rules come first, as they always did
  //  (civ-clone/web-renderer#37).
  game.requirements.add(
    deriveAvailableRules(game.playerResearch, game.tileImprovements),
    ...availableRequirements
  );

  game.rules.register(
    ...built(game.tileImprovements, game.engine),
    ...created(game.rules, game.availableTerrainFeatures),
    ...distribution(),
    ...distributionGroups(),
    ...pillaged(game.tileImprovements, game.engine),
    ...removed(game.tileImprovements, game.engine),
    ...playerPickStartTile(
      game.earthStartTiles,
      game.engine,
      game.rng,
      game.goodyHuts,
      game.terrainFeatures,
      game.rules
    ),
    ...start(game.rules, game.engine, game.landMasses),
    ...terrainChanged(
      game.terrainFeatures,
      game.players,
      game.tileImprovements,
      game.rules,
      game.rng,
      game.engine
    ),
    ...tileYield(game.tileImprovements, game.terrainFeatures),
    ...turnGlobalWarming(
      game.engine,
      game.goodyHuts,
      game.pendingEffects,
      game.rules,
      game.tileImprovements,
      game.turn,
      // The world a warming changes: there is one, and the land masses are of it.
      () => game.landMasses.entries()[0]?.tiles()[0]?.map() ?? null
    ),
    ...tileYieldModifier(game.tileImprovements, game.playerGovernments),
    ...worldGeneratorPickGenerator(game.generators, game.engine, game.rng),
    // v474.05 places special resources and Grassland's Shields by position (civ-clone/web-renderer#1307). The random
    //  rolls (`Rules/Terrain/feature`, and `getRandomFeatureRules` in `Rules/Tile/terrain-changed`) are civ1-enhanced's
    //  to register, as the "special resources at random" set in place of these.
    ...worldBuilt(game.terrainFeatures, game.rng)
  );
};

// The plugin loader imports each package for this side effect. Until it passes
// a `Game` of its own, dropping it would produce a game with silently absent
// rules — no error, just wrong behaviour.
register(defaultGame);

export default register;

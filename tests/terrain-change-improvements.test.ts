import { Desert, Forest, Grassland, Jungle, Plains, Swamp } from '../Terrains';
import { Irrigation, Mine, Road } from '../TileImprovements';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Tile from '@civ-clone/core-world/Tile';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import TileImprovementRegistry from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import removed from '../Rules/TileImprovement/removed';
import terrainChanged from '../Rules/Tile/terrain-changed';

// civ-clone/web-renderer#1112: Settlers changing a square's terrain take off its Irrigation and Mine, as v474.05 (civd
//  `CONTROL.C` ~555 and ~593, `unflag(6, ...)`). Its Road stays, and other terrain changes keep them.
describe('terrain-changed: Irrigation and Mine', (): void => {
  const change = (
    From: typeof Terrain,
    To: typeof Terrain
  ): { kept: (typeof TileImprovement)[]; removed: TileImprovement[] } => {
    const ruleRegistry = new RuleRegistry(),
      tileImprovementRegistry = new TileImprovementRegistry(),
      // A world for the patterned features (civ-clone/web-renderer#1307), which only its height and seed are asked of.
      world = { height: (): number => 50, seed: (): number => 0 },
      tile = new Tile(
        0,
        0,
        new From(),
        world as unknown as World,
        ruleRegistry
      ),
      seen: TileImprovement[] = [];

    ruleRegistry.register(
      ...terrainChanged(
        new TerrainFeatureRegistry(),
        new PlayerRegistry(),
        tileImprovementRegistry,
        ruleRegistry
      ),
      ...removed(tileImprovementRegistry, {
        emit: (event: string, at: Tile, improvement: TileImprovement) =>
          seen.push(improvement),
      } as never)
    );

    tileImprovementRegistry.register(
      new Irrigation(tile),
      new Mine(tile),
      new Road(tile)
    );

    tile.setTerrain(new To());

    return {
      kept: tileImprovementRegistry
        .getByTile(tile)
        .map(
          (improvement: TileImprovement) =>
            improvement.constructor as typeof TileImprovement
        ),
      removed: seen,
    };
  };

  (
    [
      [Forest, Plains],
      [Plains, Forest],
      [Grassland, Forest],
      [Jungle, Forest],
      [Swamp, Forest],
      [Jungle, Grassland],
      [Swamp, Grassland],
    ] as [typeof Terrain, typeof Terrain][]
  ).forEach(([From, To]): void => {
    it(`should take off Irrigation and a Mine, and keep the Road, from ${From.name} to ${To.name}`, (): void => {
      const { kept, removed } = change(From, To);

      expect(kept).eql([Road]);
      // The renderer is told of each.
      expect(
        removed.map((improvement: TileImprovement) => improvement.constructor)
      ).eql([Irrigation, Mine]);
    });
  });

  it('should keep them when the terrain changes otherwise', (): void => {
    expect(change(Plains, Desert).kept).eql([Irrigation, Mine, Road]);
  });
});

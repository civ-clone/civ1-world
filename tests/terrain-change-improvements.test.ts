import { Desert, Forest, Grassland, Jungle, Plains, Swamp } from '../Terrains';
import { Irrigation, Mine, Road } from '../TileImprovements';
import Engine from '@civ-clone/core-engine/Engine';
import { Food } from '../Yields';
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
import tileYield from '../Rules/Tile/yield';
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

// civ-clone/web-renderer#645: the renderer is told, and finds the square as it is now.
describe('terrain-changed: event', (): void => {
  it('should emit tile:terrain-changed once, with both terrains, after the yields are worked out again', (): void => {
    const ruleRegistry = new RuleRegistry(),
      terrainFeatureRegistry = new TerrainFeatureRegistry(),
      tileImprovementRegistry = new TileImprovementRegistry(),
      engine = new Engine(),
      from = new Forest(),
      to = new Grassland(),
      tile = new Tile(
        0,
        0,
        from,
        {
          height: (): number => 50,
          seed: (): number => 0,
        } as unknown as World,
        ruleRegistry
      ),
      food = (): number =>
        tile
          .yields()
          .filter((tileYield) => tileYield instanceof Food)
          .reduce((total, tileYield) => total + tileYield.value(), 0),
      heard: [Tile, Terrain, Terrain, number][] = [];

    ruleRegistry.register(
      ...tileYield(tileImprovementRegistry, terrainFeatureRegistry),
      ...terrainChanged(
        terrainFeatureRegistry,
        new PlayerRegistry(),
        tileImprovementRegistry,
        ruleRegistry,
        undefined,
        engine
      )
    );

    const before = food();

    engine.on(
      'tile:terrain-changed',
      (changed: Tile, was: Terrain, is: Terrain): void => {
        heard.push([changed, was, is, food()]);
      }
    );

    tile.setTerrain(to);
    // The terrain it already has: no change, and nothing said.
    tile.setTerrain(to);

    expect(heard).to.have.length(1);

    const [[changed, was, is, after]] = heard;

    expect([changed === tile, was === from, is === to]).to.deep.equal([
      true,
      true,
      true,
    ]);
    expect(after).to.not.equal(before);
    expect(after).to.equal(food());
  });
});

import {
  Arctic,
  Desert,
  Forest,
  Grassland,
  Hills,
  Jungle,
  Mountains,
  Ocean,
  Plains,
  River,
  Swamp,
  Tundra,
} from '../Terrains';
import { Irrigation, Mine, Pollution, Road } from '../TileImprovements';
import getRules, { GLOBAL_WARMING_RULE } from '../Rules/Turn/global-warming';
import { droughtHash, sunStage, warmed } from '../lib/globalWarming';
import End from '@civ-clone/core-turn-based-game/Rules/End';
import Engine from '@civ-clone/core-engine/Engine';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import GoodyHutRegistry from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import Loader from '@civ-clone/simple-world-generator/tests/lib/Loader';
import PendingEffectRegistry from '@civ-clone/core-pending-effect/PendingEffectRegistry';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Tile from '@civ-clone/core-world/Tile';
import TileImprovementRegistry from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import { globalWarmingState } from '@civ-clone/base-global-warming/lib/state';
import removed from '../Rules/TileImprovement/removed';
import terrainChanged, {
  getRandomFeatureRules,
} from '../Rules/Tile/terrain-changed';
import { Game, Gems, Horse, Oasis, Oil, Shield } from '../TerrainFeatures';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';

// civ-clone/web-renderer#365
describe('global warming', (): void => {
  describe('what a warming does to a square', (): void => {
    const becomes = (
      From: typeof Terrain,
      oceans: number,
      hash: number,
      warmings: number
    ) => {
      // (x, 0) has hash `11x & 7`: x = 3 × hash gives `hash`.
      const result = warmed(new From(), 3 * hash, 0, oceans, warmings);

      return [result.terrain, result.flooded, result.touched];
    };

    it('should hash a square as v474.05 does', (): void => {
      expect(droughtHash(0, 0)).equal(0);
      expect(droughtHash(1, 0)).equal(3);
      expect(droughtHash(0, 1)).equal(5);
      expect(droughtHash(79, 49)).equal((11 * 79 + 13 * 49) & 7);
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((hash) =>
        expect(droughtHash(3 * hash, 0)).equal(hash)
      );
    });

    it('should flood a coast with 7 less the warmings of its 8 neighbours Ocean', (): void => {
      expect(becomes(Desert, 7, 1, 0)).eql([Swamp, true, true]);
      expect(becomes(Plains, 7, 1, 0)).eql([Swamp, true, true]);
      expect(becomes(Grassland, 8, 1, 0)).eql([Swamp, true, true]);
      expect(becomes(Forest, 7, 1, 0)).eql([Jungle, true, true]);
      expect(becomes(Plains, 6, 1, 0)).eql([null, false, false]);
      // The third warming asks for 5.
      expect(becomes(Plains, 5, 1, 2)).eql([Swamp, true, true]);
      expect(becomes(Plains, 4, 1, 2)).eql([null, false, false]);
      // The coast comes before the drought.
      expect(becomes(Plains, 7, 0, 0)).eql([Swamp, true, true]);
    });

    it('should dry out the squares whose hash is the number of warmings before', (): void => {
      expect(becomes(Plains, 0, 0, 0)).eql([Desert, false, true]);
      expect(becomes(Grassland, 0, 0, 0)).eql([Plains, false, true]);
      expect(becomes(Forest, 0, 0, 0)).eql([Plains, false, true]);
      // A Desert stays Desert, but was picked.
      expect(becomes(Desert, 0, 0, 0)).eql([null, false, true]);
      expect(becomes(Plains, 0, 3, 0)).eql([null, false, false]);
      expect(becomes(Plains, 0, 3, 3)).eql([Desert, false, true]);
    });

    it('should leave every other terrain alone', (): void => {
      [Arctic, Hills, Jungle, Mountains, Ocean, River, Swamp, Tundra].forEach(
        (Other) => expect(becomes(Other, 8, 0, 0)).eql([null, false, false])
      );
    });

    it('should ask the same share of a hex square’s 6 neighbours', (): void => {
      const hex = (oceans: number, warmings: number) =>
        warmed(new Plains(), 3, 0, oceans, warmings, 6).flooded;

      // 7 of 8 is more than 5 of 6: all 6.
      expect(hex(5, 0)).false;
      expect(hex(6, 0)).true;
      // 6 of 8 is 4.5 of 6.
      expect(hex(4, 1)).false;
      expect(hex(5, 1)).true;
    });
  });

  it('should show the sun in four stages, and not at all at level 0', (): void => {
    expect([0, 1, 3, 4, 7, 8, 11, 12, 16, 99].map(sunStage)).eql([
      null,
      0,
      0,
      1,
      1,
      2,
      2,
      3,
      3,
      3,
    ]);
  });

  // An 80 × 50 world of Ocean with an island of Plains at x 10-29, y 10-19, a single square of Grassland in the sea at
  //  (40, 40), and a strip of four Desert squares at x 13-16, y 30, too thin to flood in a first warming.
  const setUp = async () => {
    const ruleRegistry = new RuleRegistry(),
      tileImprovementRegistry = new TileImprovementRegistry(),
      goodyHutRegistry = new GoodyHutRegistry(),
      pendingEffectRegistry = new PendingEffectRegistry(),
      engine = new Engine(),
      turn = new Turn(),
      events: [string, ...unknown[]][] = [],
      world = await new World(
        new Loader(
          50,
          80,
          Array.from({ length: 80 * 50 }, (_, i): [Terrain] => {
            const x = i % 80,
              y = Math.floor(i / 80);

            return [
              x === 40 && y === 40
                ? new Grassland()
                : y === 30 && x >= 13 && x <= 16
                ? new Desert()
                : x >= 10 && x < 30 && y >= 10 && y < 20
                ? new Plains()
                : new Ocean(),
            ];
          }),
          new TerrainFeatureRegistry()
        ),
        ruleRegistry
      ).build();

    ruleRegistry.register(
      ...getRules(
        engine,
        goodyHutRegistry,
        pendingEffectRegistry,
        ruleRegistry,
        tileImprovementRegistry,
        turn,
        () => world
      ),
      ...terrainChanged(
        new TerrainFeatureRegistry(),
        new PlayerRegistry(),
        tileImprovementRegistry,
        ruleRegistry
      ),
      ...removed(tileImprovementRegistry)
    );

    [
      'world:global-warming',
      'world:global-warming-warning',
      'goody-hut:removed',
    ].forEach((event) =>
      engine.on(event, (...args: unknown[]) => events.push([event, ...args]))
    );

    let polluted = 0;

    // The next `count` squares along the island's row 12.
    const pollute = (count: number): void =>
        Array.from({ length: count }, () =>
          world.get(10 + polluted++, 12)
        ).forEach((tile) =>
          tileImprovementRegistry.register(new Pollution(tile, ruleRegistry))
        ),
      round = (): void => {
        turn.increment();
        ruleRegistry.process(End, turn);
      },
      state = () => globalWarmingState(pendingEffectRegistry);

    return {
      events,
      goodyHutRegistry,
      pollute,
      round,
      ruleRegistry,
      state,
      tileImprovementRegistry,
      world,
    };
  };

  it('should run after the round’s other rules', async (): Promise<void> => {
    const { ruleRegistry } = await setUp();

    expect(
      ruleRegistry
        .get(End)
        .find((rule) => rule.id() === GLOBAL_WARMING_RULE)!
        .priority()
        .value()
    ).above(2000);
  });

  it('should stay at 0 with nothing polluted, and climb a step a round towards twice the polluted squares', async (): Promise<void> => {
    const { events, pollute, round, state } = await setUp();

    round();
    expect(state().level).equal(0);

    pollute(4);

    for (let i = 0; i < 12; i++) {
      round();
    }

    // The target is 8: it stops there, and with 6 squares or fewer nothing warns.
    expect(state().level).equal(8);
    expect(state().warmings).equal(0);
    expect(events).eql([]);
  });

  it('should warn at 12, warm the world on the 17th round with 9 squares polluted, and then need 11', async (): Promise<void> => {
    const { events, pollute, round, state, world } = await setUp();

    pollute(9);

    for (let i = 0; i < 16; i++) {
      round();
    }

    expect(state()).include({ level: 16, warmings: 0 });
    expect(events.map(([event]) => event)).eql([
      'world:global-warming-warning',
    ]);

    round();

    expect(state()).include({ level: 0, warmings: 1 });
    expect(events.map(([event]) => event)).eql([
      'world:global-warming-warning',
      'world:global-warming',
    ]);

    // The lone square, with 8 neighbours Ocean, flooded; the island's squares with hash 0 dried out, and its others
    //  stayed.
    expect(world.get(40, 40).terrain()).instanceOf(Swamp);
    expect(world.get(16, 16).terrain()).instanceOf(Desert);
    expect(world.get(17, 16).terrain()).instanceOf(Plains);

    const changed = events[1][2] as Tile[];

    expect(changed).include(world.get(40, 40));
    expect(changed).include(world.get(16, 16));
    expect(changed).not.include(world.get(17, 16));

    // The target is now 2 × 9 − 4 = 14: no second warming from the same 9 squares.
    for (let i = 0; i < 40; i++) {
      round();
    }

    expect(state()).include({ level: 14, warmings: 1 });

    pollute(2);

    for (let i = 0; i < 3; i++) {
      round();
    }

    expect(state()).include({ level: 0, warmings: 2 });
  });

  it('should take the Irrigation and Mine off a flooded square, leave a drought’s, and remove the huts on both', async (): Promise<void> => {
    const {
        events,
        goodyHutRegistry,
        pollute,
        round,
        ruleRegistry,
        tileImprovementRegistry,
        world,
      } = await setUp(),
      flooded = world.get(40, 40),
      dried = world.get(16, 16),
      spared = world.get(17, 16),
      improvements = (tile: Tile) =>
        tileImprovementRegistry
          .getByTile(tile)
          .map((improvement) => improvement.constructor);

    [flooded, dried].forEach((tile) =>
      tileImprovementRegistry.register(
        new Irrigation(tile, ruleRegistry),
        new Road(tile, ruleRegistry)
      )
    );
    tileImprovementRegistry.register(new Mine(flooded, ruleRegistry));
    // Two of the Desert strip's middle squares, each with 6 neighbours Ocean: (14, 30), whose hash is 0, a drought
    //  picks and leaves Desert; (15, 30) it doesn't.
    const desertPicked = world.get(14, 30),
      desertSpared = world.get(15, 30);

    [flooded, dried, spared, desertPicked, desertSpared].forEach((tile) =>
      goodyHutRegistry.register(new GoodyHut(tile, ruleRegistry))
    );

    pollute(9);

    for (let i = 0; i < 17; i++) {
      round();
    }

    expect(improvements(flooded)).eql([Road]);
    expect(improvements(dried)).eql([Irrigation, Road]);
    expect(goodyHutRegistry.getByTile(flooded)).equal(null);
    expect(goodyHutRegistry.getByTile(dried)).equal(null);
    expect(goodyHutRegistry.getByTile(spared)).not.equal(null);
    expect(desertPicked.terrain()).instanceOf(Desert);
    expect(goodyHutRegistry.getByTile(desertPicked)).equal(null);
    expect(goodyHutRegistry.getByTile(desertSpared)).not.equal(null);
    // Each hut that went is told of, the one on the unchanged Desert included.
    expect(
      events
        .filter(([event]) => event === 'goody-hut:removed')
        .map(([, hut]) => (hut as GoodyHut).tile())
    ).members([flooded, dried, desertPicked]);
  });

  // civ1-enhanced's "special resources at random", whose rules carry a square's special across a change.
  it('should carry a special onto the new terrain with special resources at random, and roll for nothing', (): void => {
    const change = (
      From: typeof Terrain,
      To: typeof Terrain,
      Special: typeof TerrainFeature | null
    ): (typeof TerrainFeature)[] => {
      const ruleRegistry = new RuleRegistry(),
        terrainFeatureRegistry = new TerrainFeatureRegistry(),
        from = new From(),
        tile = new Tile(
          0,
          0,
          from,
          { height: () => 50, seed: () => 0 } as unknown as World,
          ruleRegistry
        );
      let drawn = 0;

      ruleRegistry.register(
        ...getRandomFeatureRules(terrainFeatureRegistry, () => {
          drawn++;

          return 0;
        })
      );

      if (Special !== null) {
        terrainFeatureRegistry.register(new Special(from));
      }

      tile.setTerrain(new To());

      expect(drawn).equal(0);
      expect(terrainFeatureRegistry.getByTerrain(from)).eql([]);

      return terrainFeatureRegistry
        .getByTerrain(tile.terrain())
        .map((feature) => feature.constructor as typeof TerrainFeature);
    };

    expect(change(Plains, Swamp, Horse)).eql([Oil]);
    expect(change(Desert, Swamp, Oasis)).eql([Oil]);
    expect(change(Grassland, Swamp, Shield)).eql([]);
    expect(change(Forest, Jungle, Game)).eql([Gems]);
    expect(change(Plains, Desert, Horse)).eql([Oasis]);
    expect(change(Grassland, Plains, Shield)).eql([]);
    expect(change(Plains, Swamp, null)).eql([]);
  });
});

import { Forest, Grassland, Jungle, Ocean } from '../Terrains';
import {
  patternedFeatures,
  patternedShield,
  patternedSpecial,
} from '../lib/patterned';
import { Game as Civ1Game } from '@civ-clone/civ1-game';
import Built from '@civ-clone/core-world/Rules/Built';
import High from '@civ-clone/core-rule/Priorities/High';
import { PATTERNED_FEATURES } from '../Rules/World/built';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import ClearJungle from '@civ-clone/base-unit-action-clear-jungle/ClearJungle';
import Effect from '@civ-clone/core-rule/Effect';
import Generator from '@civ-clone/core-world-generator/Generator';
import PlantForest from '@civ-clone/base-unit-action-plant-forest/PlantForest';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import { instance as rng } from '@civ-clone/core-random';
import { register } from '../registerRules';

// civ-clone/web-renderer#1307: v474.05 works special resources and Grassland's and River's Shields out from a square's
//  position (civd `MAP.C` ~575 `patterned_cell`, `CITYMGT.C` ~1975 `tile_yield`).

describe('patterned features (civ-clone/web-renderer#1307)', (): void => {
  describe('patternedShield', (): void => {
    it("keeps a Grassland's Shield where (x * 7 + y * 11) & 2 is 0, as v474.05 takes it away where it isn't", (): void => {
      expect(
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [0, 1],
          [3, 4],
          [2, 7],
        ].map(([x, y]: number[]): boolean => patternedShield(x, y))
      ).to.deep.equal([true, false, false, true, false, true, false]);
    });
  });

  describe('patternedSpecial', (): void => {
    it('places one special in every four-by-four block away from the poles, and none on the two rows at each', (): void => {
      for (let seed = 0; seed < 64; seed++) {
        for (let blockX = 0; blockX < 20; blockX++) {
          for (let blockY = 0; blockY < 13; blockY++) {
            const squares: number[][] = [];

            for (let x = blockX * 4; x < blockX * 4 + 4; x++) {
              for (let y = blockY * 4; y < blockY * 4 + 4; y++) {
                if (patternedSpecial(x, y, 50, seed)) {
                  squares.push([x, y]);
                }
              }
            }

            if (blockY > 0 && blockY < 12) {
              expect(
                squares,
                `seed ${seed}, block ${blockX}, ${blockY}`
              ).length(1);
            }

            squares.forEach(([, y]: number[]): void => {
              expect(y).to.be.within(2, 47);
            });
          }
        }
      }
    });

    it('moves with the seed, as v474.05 does: (x >> 2) * 13 + (y >> 2) * 11 + seed, the low four bits', (): void => {
      // Block (0, 1): 11 + seed. Seed 0 puts it at x & 3 = 2, y & 3 = 3; seed 1 at 3, 0.
      expect(patternedSpecial(2, 7, 50, 0)).true;
      expect(patternedSpecial(3, 4, 50, 0)).false;
      expect(patternedSpecial(2, 7, 50, 1)).false;
      expect(patternedSpecial(3, 4, 50, 1)).true;
      // Block (1, 1): 24 + seed, so 8: x & 3 = 2, y & 3 = 0.
      expect(patternedSpecial(6, 4, 50, 0)).true;
    });

    it('keeps clear of the poles on a world of any height', (): void => {
      // Block (0, 2) with seed 0 is (1, 10): on a 12-row world that is a pole row, on a 50-row one it isn't.
      expect(patternedSpecial(1, 10, 12, 0)).false;
      expect(patternedSpecial(1, 10, 50, 0)).true;
    });
  });

  describe('patternedFeatures', (): void => {
    const names = (features: TerrainFeature[]): string[] =>
      features.map(
        (feature: TerrainFeature): string => feature.constructor.name
      );

    it("gives a terrain its own special, Grassland none to show, and Grassland's Shield by its pattern", (): void => {
      expect(names(patternedFeatures(new Forest(), 2, 7, 50, 0))).to.deep.equal(
        ['Game']
      );
      expect(names(patternedFeatures(new Ocean(), 2, 7, 50, 0))).to.deep.equal([
        'Fish',
      ]);
      expect(names(patternedFeatures(new Grassland(), 2, 7, 50, 0))).to.deep
        .empty;
      expect(
        names(patternedFeatures(new Grassland(), 3, 4, 50, 0))
      ).to.deep.equal(['Shield']);
      expect(names(patternedFeatures(new Forest(), 3, 4, 50, 0))).to.deep.empty;
    });
  });

  describe('on a world', (): void => {
    // An 8 by 12 world of `Base`, with `Others` at the squares given, built with seed 0: its specials are at (2, 7) and
    //  (6, 4), the only ones off the two rows at each pole.
    const build = async (
      Base: typeof Terrain,
      others: [number, number, typeof Terrain][] = []
    ): Promise<[Civ1Game, World]> => {
      const game = new Civ1Game();

      register(game);

      class Fixed extends Generator {
        generate(): Promise<Terrain[]> {
          return Promise.resolve(
            Array.from({ length: 8 * 12 }, (_, i: number): Terrain => {
              const [, , Other] = others.find(
                ([x, y]: [number, number, typeof Terrain]): boolean =>
                  i === y * 8 + x
              ) ?? [0, 0, Base];

              return new Other(game.rules);
            })
          );
        }
      }

      const world = new World(new Fixed(12, 8), game.rules, game.landMasses);

      world.seed((): number => 0);

      return [game, await world.build()];
    };

    const features = (game: Civ1Game, world: World): string[] =>
      game.terrainFeatures
        .entries()
        .map((feature: TerrainFeature): string => {
          const tile = world
            .entries()
            .find((tile) => tile.terrain() === feature.terrain())!;

          return `${feature.constructor.name} ${tile.x()},${tile.y()}`;
        })
        .sort();

    it("lays each square's features once the world is built, rolling nothing", async (): Promise<void> => {
      const calls = rng.calls(),
        [game, world] = await build(Forest);

      expect(features(game, world)).to.deep.equal(['Game 2,7', 'Game 6,4']);
      expect(rng.calls()).to.equal(calls);
    });

    it('lays them before any other rule of a built world reads the squares, as civ1-player ranking start squares does', async (): Promise<void> => {
      const game = new Civ1Game(),
        seen: string[][] = [];

      // A rule of the usual priority, registered ahead of civ1-world's, as a plugin loaded before it would be.
      game.rules.register(
        new Built(
          new Effect((world: World): void => {
            seen.push(features(game, world));
          })
        )
      );

      register(game);

      class Grass extends Generator {
        generate(): Promise<Terrain[]> {
          return Promise.resolve(
            Array.from(
              { length: 8 * 12 },
              (): Terrain => new Grassland(game.rules)
            )
          );
        }
      }

      const world = new World(new Grass(12, 8), game.rules, game.landMasses);

      world.seed((): number => 0);
      await world.build();

      expect(seen).to.deep.equal([features(game, world)]);
      expect(seen[0]).length.above(0);
    });

    it('lays them as a `Shaped` rule, keeping its id, so even a `High` `Built` rule registered first finds them', async (): Promise<void> => {
      const game = new Civ1Game(),
        seen: string[][] = [];

      game.rules.register(
        new Built(
          new High(),
          new Effect((world: World): void => {
            seen.push(features(game, world));
          })
        )
      );

      register(game);

      const rule = game.rules.getById(PATTERNED_FEATURES);

      expect(rule).to.be.instanceOf(Shaped);
      expect(PATTERNED_FEATURES).to.equal(
        'civ1-world:world/built/patterned-features'
      );

      class Grass extends Generator {
        generate(): Promise<Terrain[]> {
          return Promise.resolve(
            Array.from(
              { length: 8 * 12 },
              (): Terrain => new Grassland(game.rules)
            )
          );
        }
      }

      const world = new World(new Grass(12, 8), game.rules, game.landMasses);

      world.seed((): number => 0);
      await world.build();

      expect(seen).to.deep.equal([features(game, world)]);
      expect(seen[0]).length.above(0);
    });

    it("draws the world's seed once, from the game's random source, when nothing has asked for it before", async (): Promise<void> => {
      const game = new Civ1Game();

      register(game);

      class Grass extends Generator {
        generate(): Promise<Terrain[]> {
          return Promise.resolve(
            Array.from(
              { length: 8 * 12 },
              (): Terrain => new Grassland(game.rules)
            )
          );
        }
      }

      const world = new World(new Grass(12, 8), game.rules, game.landMasses),
        calls = game.rng.calls();

      await world.build();

      expect(game.rng.calls()).to.equal(calls + 1);
      expect(world.seed()).to.be.within(0, 0x7fff);
    });

    it('gives Grassland its Shields by the pattern, and shows no special on it', async (): Promise<void> => {
      const [game, world] = await build(Grassland);

      expect(features(game, world)).to.deep.equal(
        world
          .entries()
          .filter((tile): boolean => patternedShield(tile.x(), tile.y()))
          .map((tile): string => `Shield ${tile.x()},${tile.y()}`)
          .sort()
      );
    });

    it("brings out a Grassland's hidden special when it is planted to Forest", async (): Promise<void> => {
      const [game, world] = await build(Ocean, [
          [2, 7, Grassland],
          [3, 6, Grassland],
        ]),
        plant = (x: number, y: number): void => {
          const tile = world.get(x, y);

          PlantForest.complete(
            new PlantForest(
              tile,
              tile,
              null as never,
              game.rules,
              game.terrainFeatures
            ) as never
          );
        };

      plant(2, 7);
      plant(3, 6);

      expect(features(game, world)).to.deep.equal(['Fish 6,4', 'Game 2,7']);
    });

    it("gives a cleared Jungle the square's own Shield, rolling nothing", async (): Promise<void> => {
      const [game, world] = await build(Ocean, [
          [3, 4, Jungle],
          [2, 7, Jungle],
        ]),
        clear = (x: number, y: number): void => {
          const tile = world.get(x, y);

          ClearJungle.complete(
            new ClearJungle(
              tile,
              tile,
              null as never,
              game.rules,
              game.terrainFeatures
            ) as never
          );
        };

      expect(features(game, world)).to.deep.equal(['Fish 6,4', 'Gems 2,7']);

      const calls = rng.calls();

      clear(3, 4);
      clear(2, 7);

      expect(rng.calls()).to.equal(calls);
      expect(world.get(3, 4).terrain()).instanceof(Grassland);
      expect(features(game, world)).to.deep.equal(['Fish 6,4', 'Shield 3,4']);
    });
  });
});
